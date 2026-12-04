"""Auditoría de las acciones directas del propietario (ADR-0008, ADR-0025)."""

import pytest

from lifeos.application.owner_audit import OwnerAudit
from lifeos.ports.logs import AuditRecord, AuditResult, LogWriteError
from tests.fakes import FakeClock, MemoryAuditLog
from tests.planning_builders import NOW

pytestmark = pytest.mark.unit


def test_a_failing_operation_is_audited_as_error_and_re_raised() -> None:
    audit = MemoryAuditLog()

    def boom() -> None:
        raise OSError("disco lleno")

    with pytest.raises(OSError, match="disco lleno"):
        OwnerAudit(audit, FakeClock(NOW)).run("registrar_gimnasio", "Diario/x.md", boom)
    assert [r.result for r in audit.records] == [AuditResult.INTENTO, AuditResult.ERROR]
    assert len({r.correlation_id for r in audit.records}) == 1


def test_if_the_error_cannot_be_audited_the_original_error_wins() -> None:
    class BrokenAfterFirst(MemoryAuditLog):
        def append(self, record: AuditRecord) -> None:
            if self.records:
                raise LogWriteError("log no disponible")
            super().append(record)

    def boom() -> None:
        raise OSError("disco lleno")

    with pytest.raises(OSError, match="disco lleno") as caught:
        OwnerAudit(BrokenAfterFirst(), FakeClock(NOW)).run("completar_tarea", "t-aaaaaa", boom)
    assert isinstance(caught.value.__cause__, LogWriteError)


def test_without_the_attempt_record_nothing_runs() -> None:
    class Broken(MemoryAuditLog):
        def append(self, record: AuditRecord) -> None:
            raise LogWriteError("log no disponible")

    ran: list[bool] = []
    with pytest.raises(LogWriteError):
        OwnerAudit(Broken(), FakeClock(NOW)).run(
            "completar_tarea", "t-aaaaaa", lambda: ran.append(True)
        )
    assert ran == []
