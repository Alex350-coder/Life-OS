"""Completar y reabrir una tarea con la casilla (ADR-0025).

Es una acción explícita del propietario (RULES D.4), inmediata y reversible:
- completar pone `[x]` y la fecha ✅ de hoy;
- reabrir vuelve a `[ ]` y quita la fecha; el estado anterior se recupera porque sale de la
  casilla.

Repetir no escribe nada. Una tarea cancelada no se toca desde aquí.
"""

from lifeos.application.coach import CoachSession
from lifeos.application.owner_audit import OwnerAudit
from lifeos.application.tasks import ApplicationError, LocatedTask, find_task, update_task
from lifeos.domain.ids import TaskId
from lifeos.domain.task import Checkbox
from lifeos.ports.clock import Clock
from lifeos.ports.logs import AuditLog
from lifeos.ports.vault import VaultStore


class TaskCompletion:
    def __init__(
        self, vault: VaultStore, coach: CoachSession, clock: Clock, audit: AuditLog
    ) -> None:
        self._vault = vault
        self._coach = coach
        self._audit = OwnerAudit(audit, clock)

    def _current(self, task_id: TaskId) -> LocatedTask:
        located = find_task(self._vault, task_id)
        if located.task.checkbox is Checkbox.CANCELLED:
            raise ApplicationError(
                f"la tarea {task_id} está cancelada: cámbiala a mano en la bóveda"
            )
        return located

    def complete(self, task_id: TaskId) -> LocatedTask:
        located = self._current(task_id)
        if located.task.checkbox is Checkbox.DONE:
            return located
        today = self._coach.today()
        return self._audit.run(
            "completar_tarea",
            str(task_id),
            lambda: update_task(self._vault, task_id, checkbox=Checkbox.DONE, done_on=today),
        )

    def reopen(self, task_id: TaskId) -> LocatedTask:
        located = self._current(task_id)
        if located.task.checkbox is Checkbox.PENDING:
            return located
        return self._audit.run(
            "reabrir_tarea",
            str(task_id),
            lambda: update_task(self._vault, task_id, checkbox=Checkbox.PENDING),
        )
