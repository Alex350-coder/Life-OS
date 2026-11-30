"""Google Calendar en la web, solo lectura (F10-T04, DT-27, ADR-0017).

- `GET /api/calendario`: qué permisos están conectados. Lee los tokens locales y nunca llama
  a Google ni devuelve el token.
- `GET /api/calendario/disponibilidad`: lo mismo que `lifeos-calendario disponibilidad`, es
  decir, los intervalos ocupados de la semana y los bloques del plan que chocan con ellos.

- `POST /api/calendario/limpieza/vista-previa` y `POST /api/calendario/limpieza` (ADR-0024):
  qué eventos de Life OS de una semana se borrarían y el borrado. Es la única escritura en
  Google desde la web: solo borra en el calendario propio, con la herramienta
  `publicar_calendario` y auditoría por evento. La interfaz exige ver la vista previa antes.

Conectar, publicar y revocar siguen solo en la CLI: necesitan el navegador, una vista previa y
`--confirmar` (RULES G.4 y G.5). Sesión, CSRF, Host y Origin los aplica el middleware (SEC-11).
"""

import time
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import Annotated
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse

from lifeos.application.calendar_publication import CalendarPublisher, ClearPreview
from lifeos.application.jefe import ExternalView
from lifeos.bootstrap import GOOGLE_CLIENT_ID_ENV, calendar_access
from lifeos.domain.calendar_sync import PublishedEntry
from lifeos.domain.external import ExternalBusy
from lifeos.domain.text import printable
from lifeos.domain.weeks import IsoWeek
from lifeos.ports.calendar import GrantStatus
from lifeos.ports.config import ConfigRejectedError
from lifeos.web import serialize
from lifeos.web.errors import ok
from lifeos.web.runtime import SetupError, WebRuntime, jefe
from lifeos.web.schemas import CalendarClearIn

router = APIRouter(prefix="/api/calendario")
type Json = dict[str, object]
# Cada lectura de la disponibilidad es una llamada a Google: una vista que se monta varias
# veces reutiliza la respuesta unos segundos, como los indicadores.
CACHE_TTL_S = 30.0
MAX_CACHED_WEEKS = 16  # acota la memoria: cada semana distinta es una entrada
WEEK_CHARS = 10  # AAAA-Wnn


@dataclass(slots=True)
class AvailabilityCache:
    clock: Callable[[], float] = time.monotonic
    entries: dict[str, tuple[float, Json]] = field(default_factory=dict)

    def get(self, key: str) -> Json | None:
        hit = self.entries.get(key)
        if hit is None or self.clock() - hit[0] >= CACHE_TTL_S:
            return None
        return hit[1]

    def put(self, key: str, data: Json) -> None:
        now = self.clock()
        fresh = {k: v for k, v in self.entries.items() if now - v[0] < CACHE_TTL_S and k != key}
        newest = sorted(fresh.items(), key=lambda item: item[1][0])[-(MAX_CACHED_WEEKS - 1) :]
        self.entries = {**dict(newest), key: (now, data)}


def _cache(request: Request) -> AvailabilityCache:
    cache = getattr(request.app.state, "calendar_cache", None)
    if not isinstance(cache, AvailabilityCache):
        cache = AvailabilityCache()
        request.app.state.calendar_cache = cache
    return cache


def _grant(status: GrantStatus) -> Json:
    return {
        "grant": status.grant,
        "scope": status.scope,
        "connected": status.connected,
        "obtained": status.obtained.isoformat() if status.obtained is not None else None,
        "problem": printable(status.problem) if status.problem else None,
    }


def _span(zone: ZoneInfo, start: datetime, end: datetime) -> str:
    a, b = start.astimezone(zone), end.astimezone(zone)
    tail = f"{b:%H:%M}" if b.date() == a.date() else f"{b:%Y-%m-%d %H:%M}"
    return f"{a:%H:%M}–{tail}"


def _busy(item: ExternalBusy, zone: ZoneInfo) -> Json:
    start, end = item.interval.start, item.interval.end
    return {
        "day": start.astimezone(zone).date().isoformat(),
        "span": _span(zone, start, end),
        "start": start.isoformat(),
        "end": end.isoformat(),
        "source": printable(item.source),
        "confidence": item.confidence.value,
    }


def serialize_availability(view: ExternalView) -> Json:
    zone = view.zone
    ordered = sorted(view.external, key=lambda b: b.interval.start.timestamp())
    return {
        "week": view.week.render(),
        "zone": zone.key,
        "plan_path": view.path,
        "plan_status": view.status.value if view.status is not None else None,
        "busy": [_busy(item, zone) for item in ordered],
        "clashes": [
            {"block": serialize.block(block, zone), "busy": _busy(hit, zone)}
            for block, hit in view.clashes
        ],
    }


@router.get("")
def estado(request: Request) -> JSONResponse:
    web: WebRuntime = request.app.state.web
    if not (web.settings.environ.get(GOOGLE_CLIENT_ID_ENV) or "").strip():
        return ok({"configured": False, "grants": [], "can_read": False, "problem": None})
    tools = web.base.calendar
    # Los permisos se leen al arrancar: uno conectado después pide reiniciar lifeos-web.
    can_read = tools is not None and tools.can_read
    try:
        statuses = calendar_access(web.settings).status()
    except ConfigRejectedError as error:  # cliente mal configurado: se muestra, no es un 503
        problem = printable(str(error))
        return ok({"configured": True, "grants": [], "can_read": can_read, "problem": problem})
    grants = [_grant(s) for s in statuses]
    return ok({"configured": True, "grants": grants, "can_read": can_read, "problem": None})


@router.get("/disponibilidad")
def disponibilidad(
    request: Request,
    semana: Annotated[str | None, Query(max_length=WEEK_CHARS)] = None,
) -> JSONResponse:
    week = IsoWeek.parse(semana) if semana else None
    cache = _cache(request)
    key = str(week) if week is not None else ""
    cached = cache.get(key)
    if cached is not None:
        return ok(cached)
    web: WebRuntime = request.app.state.web
    data = serialize_availability(jefe(web.base).eventos_externos(week))
    cache.put(key, data)
    return ok(data)


# --- Limpiar una semana (ADR-0024) ---------------------------------------------------------------


def _publisher(web: WebRuntime) -> CalendarPublisher:
    if web.base.calendar_publisher is None:
        raise SetupError("no hay agente Jefe configurado (config/agents/jefe.yaml y la política)")
    return web.base.calendar_publisher


def _event(entry: PublishedEntry, zone: ZoneInfo) -> Json:
    start, end = entry.interval.start, entry.interval.end
    # Sin id ni clave del evento: la interfaz no los necesita para nada.
    return {
        "day": start.astimezone(zone).date().isoformat(),
        "span": _span(zone, start, end),
        "title": printable(entry.title),
        "start": start.isoformat(),
        "end": end.isoformat(),
    }


def serialize_clear(preview: ClearPreview) -> Json:
    zone = preview.zone
    return {
        "week": preview.week.render(),
        "zone": zone.key,
        "events": [_event(e, zone) for e in preview.events],
    }


@router.post("/limpieza/vista-previa")
def limpieza_previa(request: Request, body: CalendarClearIn) -> JSONResponse:
    web: WebRuntime = request.app.state.web
    week = IsoWeek.parse(body.semana) if body.semana else None
    return ok(serialize_clear(_publisher(web).clear_preview(week)))


@router.post("/limpieza")
def limpieza(request: Request, body: CalendarClearIn) -> JSONResponse:
    web: WebRuntime = request.app.state.web
    week = IsoWeek.parse(body.semana) if body.semana else None
    with web.writing():
        result = _publisher(web).clear(week)
    _cache(request).entries = {}  # lo publicado cambió
    return ok({**serialize_clear(result.preview), "deleted": result.deleted})
