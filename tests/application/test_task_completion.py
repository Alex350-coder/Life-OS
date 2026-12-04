"""Completar y reabrir una tarea con la casilla (ADR-0025). Datos inventados."""

import pytest

from lifeos.adapters.filesystem_vault import FilesystemVault
from lifeos.application.coach import CoachSession
from lifeos.application.task_completion import TaskCompletion
from lifeos.application.tasks import ApplicationError, TaskNotFoundError
from lifeos.application.tools import ToolRegistry
from lifeos.domain.task import TaskStatus
from lifeos.ports.logs import AuditResult
from lifeos.ports.vault import VaultPath
from tests import config_samples as samples
from tests.application.conftest import WriteNote
from tests.daily_builders import TASKS
from tests.fakes import FakeClock, MemoryAuditLog
from tests.planning_builders import MON, at, tid
from tests.planning_samples import HORARIO

pytestmark = pytest.mark.integration
NOTE = "01-Universidad/redes.md"
NOTE_PATH = VaultPath.parse(NOTE)
A = tid("t-aaaaaa")


@pytest.fixture
def audit() -> MemoryAuditLog:
    return MemoryAuditLog()


@pytest.fixture
def completion(
    vault: FilesystemVault, audit: MemoryAuditLog, write_note: WriteNote
) -> TaskCompletion:
    write_note("_sistema/horario.md", HORARIO)
    write_note(NOTE, TASKS + "- [-] Cancelada [id:: t-dddddd] [area:: universidad]\n")
    clock = FakeClock(at(MON, "10:15"))
    coach = CoachSession(ToolRegistry(vault, samples.effective(), audit, clock), clock)
    return TaskCompletion(vault, coach, clock, audit)


def _line(vault: FilesystemVault, task_id: str) -> str:  # la línea de esa tarea
    return next(line for line in vault.read(NOTE_PATH).text.splitlines() if task_id in line)


def test_complete_marks_done_with_todays_date_and_audits(
    completion: TaskCompletion, vault: FilesystemVault, audit: MemoryAuditLog
) -> None:
    done = completion.complete(A)
    assert done.task.status is TaskStatus.COMPLETADA
    assert _line(vault, "t-aaaaaa").startswith("- [x] Informe de redes")
    assert _line(vault, "t-aaaaaa").endswith(f"✅ {MON.isoformat()}")
    assert [(r.actor, r.action, r.target, r.result) for r in audit.records] == [
        ("propietario", "completar_tarea", "t-aaaaaa", AuditResult.INTENTO),
        ("propietario", "completar_tarea", "t-aaaaaa", AuditResult.OK),
    ]


def test_reopen_restores_the_line_and_audits(
    completion: TaskCompletion, vault: FilesystemVault, audit: MemoryAuditLog
) -> None:
    before = vault.read(NOTE_PATH).text
    completion.complete(A)
    reopened = completion.reopen(A)
    assert reopened.task.status is not TaskStatus.COMPLETADA
    assert vault.read(NOTE_PATH).text == before
    assert [r.action for r in audit.records if r.result is AuditResult.OK] == [
        "completar_tarea",
        "reabrir_tarea",
    ]


def test_repeating_is_harmless_and_writes_nothing(
    completion: TaskCompletion, vault: FilesystemVault, audit: MemoryAuditLog
) -> None:
    completion.complete(A)
    text, records = vault.read(NOTE_PATH).text, len(audit.records)
    completion.complete(A)
    assert (vault.read(NOTE_PATH).text, len(audit.records)) == (text, records)
    completion.reopen(tid("t-bbbbbb"))  # ya estaba pendiente
    assert len(audit.records) == records


def test_cancelled_tasks_are_not_completed_nor_reopened(completion: TaskCompletion) -> None:
    with pytest.raises(ApplicationError, match="cancelada"):
        completion.complete(tid("t-dddddd"))
    with pytest.raises(ApplicationError, match="cancelada"):
        completion.reopen(tid("t-dddddd"))


def test_unknown_task_is_a_clear_error(completion: TaskCompletion) -> None:
    with pytest.raises(TaskNotFoundError):
        completion.complete(tid("t-zzzzzz"))
