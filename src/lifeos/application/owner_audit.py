"""Auditoría de las acciones directas del propietario (ADR-0008, ADR-0025).

Cada escritura se anota antes (`intento`) y después (`ok` o `error`) con el actor
`propietario`. Si la auditoría del `intento` falla, no se escribe nada.
"""

import uuid
from collections.abc import Callable
from typing import TypeVar

from lifeos.ports.clock import Clock
from lifeos.ports.logs import AuditLog, AuditRecord, AuditResult, LogWriteError

OWNER = "propietario"
T = TypeVar("T")


class OwnerAudit:
    def __init__(self, audit: AuditLog, clock: Clock) -> None:
        self._audit = audit
        self._clock = clock

    def _log(self, correlation: str, action: str, target: str, result: AuditResult) -> None:
        self._audit.append(
            AuditRecord(
                ts=self._clock.now(),
                correlation_id=correlation,
                actor=OWNER,
                action=action,
                target=target,
                result=result,
            )
        )

    def run(self, action: str, target: str, operation: Callable[[], T]) -> T:
        correlation = uuid.uuid4().hex
        self._log(correlation, action, target, AuditResult.INTENTO)
        try:
            result = operation()
        except Exception as error:
            try:
                self._log(correlation, action, target, AuditResult.ERROR)
            except LogWriteError as log_error:
                raise error from log_error
            raise
        self._log(correlation, action, target, AuditResult.OK)
        return result
