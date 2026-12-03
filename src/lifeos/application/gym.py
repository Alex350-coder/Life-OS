"""Marcar si fuiste al gimnasio un día (ADR-0025).

Solo lo marca el propietario: nunca se deduce del plan (RULES D.4). Se escribe en `## Hábitos`
de `Diario/AAAA-MM-DD.md` y se crea la nota si falta. Se admite hoy y hasta un año atrás, para
rellenar un día olvidado, pero nunca el futuro.
"""

from datetime import date, timedelta

from lifeos.application.coach import CoachSession
from lifeos.application.owner_audit import OwnerAudit
from lifeos.application.tasks import ApplicationError
from lifeos.domain.habits import with_gym
from lifeos.domain.plan_note import daily_path
from lifeos.ports.clock import Clock
from lifeos.ports.logs import AuditLog
from lifeos.ports.vault import NoteNotFoundError, VaultPath, VaultStore

MAX_PAST_DAYS = 366


class GymLog:
    def __init__(
        self, vault: VaultStore, coach: CoachSession, clock: Clock, audit: AuditLog
    ) -> None:
        self._vault = vault
        self._coach = coach
        self._audit = OwnerAudit(audit, clock)

    def _write(self, path: VaultPath, day: date, went: bool) -> None:
        try:
            snapshot = self._vault.read(path)
        except NoteNotFoundError:
            self._vault.write(path, with_gym(None, day, went=went), expected=None)
            return
        self._vault.write(path, with_gym(snapshot.text, day, went=went), expected=snapshot.version)

    def mark(self, day: date | None, *, went: bool) -> date:
        today = self._coach.today()
        target = day or today
        if target > today:
            raise ApplicationError(f"{target} está en el futuro: marca el gimnasio hoy o antes")
        if target < today - timedelta(days=MAX_PAST_DAYS):
            raise ApplicationError(f"{target} es de hace más de un año")
        path = VaultPath.parse(daily_path(target))
        self._audit.run("registrar_gimnasio", str(path), lambda: self._write(path, target, went))
        return target
