"""Publicación del plan aprobado en Google Calendar (F7-T03, ADR-0017, RULES G.4–G.5).

1. Lee el plan vigente de la semana (el último de la cadena, ADR-0011). Si no está aprobado,
   no se publica nada.
2. Calcula qué crear, actualizar y borrar comparando claves con lo ya publicado (sin duplicados).
3. `preview` solo muestra ese cambio; `publish` lo aplica como el Jefe, con la herramienta
   `publicar_calendario` y auditoría por operación. La presentación pide la confirmación
   explícita del propietario antes de llamar a `publish`.

Limpiar una semana (ADR-0024) es lo contrario: borra todos los eventos que Life OS publicó para
esa semana en su propio calendario, también los pasados, con la misma herramienta y la misma
auditoría por evento. No exige un plan aprobado. `clear_preview` no escribe nada.
"""

from dataclasses import dataclass
from datetime import datetime
from zoneinfo import ZoneInfo

from lifeos.application.calendar_tools import AppliedSync, CalendarTools
from lifeos.application.jefe import JefePlanner
from lifeos.application.tasks import ApplicationError
from lifeos.application.tools import ActorContext
from lifeos.domain.calendar_sync import PublishedEntry, SyncPlan, desired_entries, plan_sync
from lifeos.domain.capacity import local_datetime
from lifeos.domain.plan import PlanStatus
from lifeos.domain.schedule import MINUTES_PER_DAY
from lifeos.domain.weeks import IsoWeek
from lifeos.ports.clock import Clock


class CalendarNotApprovedError(ApplicationError):
    """La semana no tiene un plan aprobado: no se publica nada (RULES G.5)."""


@dataclass(frozen=True, slots=True)
class CalendarPreview:
    week: IsoWeek
    zone: ZoneInfo
    path: str  # nota del plan aprobado que se publica
    sync: SyncPlan
    # Avisos para el propietario: bloques que ahora pisan un evento externo, o que no se pudo
    # comprobar. No bloquean: el plan ya está aprobado; se corrige con `semana --replanificar`.
    warnings: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class CalendarResult:
    preview: CalendarPreview
    applied: AppliedSync


@dataclass(frozen=True, slots=True)
class ClearPreview:
    week: IsoWeek
    zone: ZoneInfo
    events: tuple[PublishedEntry, ...]  # eventos de Life OS que se borrarían, en orden


@dataclass(frozen=True, slots=True)
class ClearResult:
    preview: ClearPreview
    deleted: int


class CalendarPublisher:
    def __init__(self, jefe: JefePlanner, calendar: CalendarTools, clock: Clock) -> None:
        self._jefe = jefe
        self._calendar = calendar
        self._clock = clock

    def _warnings(self, week: IsoWeek) -> tuple[str, ...]:
        if not self._calendar.can_read:
            return ()
        try:
            view = self._jefe.eventos_externos(week)
        except ApplicationError as error:
            return (f"no se comprobaron los eventos externos: {error}",)
        return tuple(
            f"'{block.title}' ({block.interval.start.astimezone(view.zone):%Y-%m-%d %H:%M}) pisa "
            f"un intervalo ocupado de {hit.source}: replanifica con 'lifeos semana --replanificar'"
            for block, hit in view.clashes
        )

    def _prepare(self, week: IsoWeek | None) -> tuple[ActorContext, CalendarPreview]:
        view = self._jefe.semana(week)
        if view.path is None:
            raise CalendarNotApprovedError(f"no hay plan para {view.week}: nada que publicar")
        if view.status is not PlanStatus.APROBADO:
            raise CalendarNotApprovedError(
                f"el plan vigente de {view.week} ({view.path}) no está aprobado: usa primero "
                "'lifeos aprobar'"
            )
        actor = self._jefe.new_actor()
        start, end = _week_range(view.week, view.zone)
        label = view.week.render()
        published = self._calendar.published(actor, label, start, end)
        sync = plan_sync(
            desired_entries(view.week, view.blocks), published, not_before=self._clock.now()
        )
        preview = CalendarPreview(view.week, view.zone, view.path, sync, self._warnings(view.week))
        return actor, preview

    def preview(self, week: IsoWeek | None = None) -> CalendarPreview:
        """Lo que haría `publish`, sin escribir nada."""
        return self._prepare(week)[1]

    def publish(self, week: IsoWeek | None = None) -> CalendarResult:
        """Aplica el cambio recalculado en este momento (lo publicado pudo cambiar)."""
        actor, preview = self._prepare(week)
        if preview.sync.is_empty:
            return CalendarResult(preview, AppliedSync(0, 0, 0))
        applied = self._calendar.apply(actor, preview.week.render(), preview.sync)
        return CalendarResult(preview, applied)

    def _prepare_clear(self, week: IsoWeek | None) -> tuple[ActorContext, ClearPreview]:
        view = self._jefe.semana(week)
        actor = self._jefe.new_actor()
        start, end = _week_range(view.week, view.zone)
        published = self._calendar.published(actor, view.week.render(), start, end)
        ordered = tuple(sorted(published, key=lambda e: e.interval.start.timestamp()))
        return actor, ClearPreview(view.week, view.zone, ordered)

    def clear_preview(self, week: IsoWeek | None = None) -> ClearPreview:
        """Lo que borraría `clear`, sin escribir nada."""
        return self._prepare_clear(week)[1]

    def clear(self, week: IsoWeek | None = None) -> ClearResult:
        """Borra lo publicado en este momento (puede diferir de la vista previa)."""
        actor, preview = self._prepare_clear(week)
        if not preview.events:
            return ClearResult(preview, 0)
        sync = SyncPlan(create=(), update=(), delete=preview.events, unchanged=0)
        applied = self._calendar.apply(actor, preview.week.render(), sync)
        return ClearResult(preview, applied.deleted)


def _week_range(week: IsoWeek, zone: ZoneInfo) -> tuple[datetime, datetime]:
    days = week.days()
    return local_datetime(days[0], 0, zone), local_datetime(days[-1], MINUTES_PER_DAY, zone)
