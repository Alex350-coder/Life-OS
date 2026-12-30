"""Sesiones de actividades: casilla, cierre, constancia y lectura del Jefe (ADR-0027)."""

import pytest

from lifeos.adapters.filesystem_vault import FilesystemVault
from lifeos.application.closing import DailyClosing
from lifeos.application.coach import CoachSession
from lifeos.application.constancy import constancy
from lifeos.application.jefe import JefePlanner
from lifeos.application.task_completion import TaskCompletion
from lifeos.application.tasks import find_task
from lifeos.application.tools import ToolRegistry
from lifeos.domain.closing import AnswerKind, ClosingAnswer
from lifeos.domain.sessions import read_sessions, with_session
from lifeos.domain.task import Checkbox, Effort
from lifeos.ports.vault import VaultPath
from tests import config_samples as samples
from tests.application.conftest import WriteNote
from tests.daily_builders import TASKS, monday_note
from tests.fakes import FakeClock, MemoryAuditLog
from tests.planning_builders import MON, WEEK, at, tid
from tests.planning_samples import HORARIO

pytestmark = pytest.mark.integration
A = tid("t-aaaaaa")
NOTE = VaultPath.parse("01-Universidad/redes.md")
DAILY = VaultPath.parse("Diario/2026-11-02.md")


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock(at(MON, "21:00"))


@pytest.fixture
def audit() -> MemoryAuditLog:
    return MemoryAuditLog()


@pytest.fixture
def tools(
    vault: FilesystemVault, audit: MemoryAuditLog, clock: FakeClock, write_note: WriteNote
) -> ToolRegistry:
    lines = [
        f"{line} [frecuencia:: 2-3]" if "t-aaaaaa" in line else line for line in TASKS.splitlines()
    ]
    write_note("_sistema/horario.md", HORARIO)
    write_note(str(NOTE), "\n".join(lines) + "\n")
    return ToolRegistry(vault, samples.effective(), audit, clock)


@pytest.fixture
def completion(
    vault: FilesystemVault, tools: ToolRegistry, clock: FakeClock, audit: MemoryAuditLog
) -> TaskCompletion:
    return TaskCompletion(vault, CoachSession(tools, clock), clock, audit)


def _sessions(vault: FilesystemVault) -> frozenset[object]:
    return frozenset(read_sessions(vault.read(DAILY).text))


def test_the_box_records_a_session_and_the_activity_stays_open(
    completion: TaskCompletion, vault: FilesystemVault, audit: MemoryAuditLog
) -> None:
    before = vault.read(NOTE).text
    completion.complete(A)
    completion.complete(A)  # repetir no escribe nada
    assert vault.read(NOTE).text == before
    assert _sessions(vault) == {A}
    assert [r.action for r in audit.records if r.actor == "propietario"] == [
        "registrar_sesion",
        "registrar_sesion",
    ]
    completion.reopen(A)
    assert _sessions(vault) == frozenset()


def test_a_retired_activity_can_be_reopened(
    completion: TaskCompletion, vault: FilesystemVault
) -> None:
    line = "- [x] Vieja [id:: t-aaaaaa] [area:: carrera] [frecuencia:: 1]\n"
    vault.write(NOTE, line, expected=vault.read(NOTE).version)
    completion.reopen(A)
    assert find_task(vault, A).task.checkbox is Checkbox.PENDING


@pytest.mark.parametrize(
    "answer",
    [
        ClosingAnswer(A, AnswerKind.HECHA),
        ClosingAnswer(A, AnswerKind.PARCIAL, remaining=Effort(30)),
    ],
)
def test_the_closing_records_a_session_without_changing_the_activity(
    answer: ClosingAnswer,
    vault: FilesystemVault,
    tools: ToolRegistry,
    clock: FakeClock,
    audit: MemoryAuditLog,
    write_note: WriteNote,
) -> None:
    write_note(str(DAILY), monday_note())
    before = vault.read(NOTE).text
    closing = DailyClosing(vault, CoachSession(tools, clock), clock, audit)
    closing.apply((answer,))
    assert vault.read(NOTE).text == before
    assert _sessions(vault) == {A}


def test_the_closing_does_not_ask_for_a_session_already_marked(
    completion: TaskCompletion,
    vault: FilesystemVault,
    tools: ToolRegistry,
    clock: FakeClock,
    audit: MemoryAuditLog,
    write_note: WriteNote,
) -> None:
    write_note(str(DAILY), monday_note())
    completion.complete(A)
    preview = DailyClosing(vault, CoachSession(tools, clock), clock, audit).preview(())
    assert preview.done == (A,)


def test_sessions_count_for_constancy_and_reach_the_planner(
    completion: TaskCompletion, vault: FilesystemVault, tools: ToolRegistry, clock: FakeClock
) -> None:
    completion.complete(A)
    assert constancy(vault, MON, days=1).days[0].tasks == 1
    assert JefePlanner(tools, clock).context(WEEK).sessions[A] == {MON}


def test_with_session_keeps_the_rest_of_the_note() -> None:
    text = "# Mi día\n\n## Sesiones\n- [sesion:: t-bbbbbb]\n\n## Notas\nhola\n"
    added = with_session(text, MON, A, done=True)
    assert read_sessions(added) == {A, tid("t-bbbbbb")}
    assert with_session(added, MON, A, done=False) == text
    assert with_session(text, MON, A, done=False) == text
    assert read_sessions("## Sesiones\n- [sesion:: roto]\n") == frozenset()
