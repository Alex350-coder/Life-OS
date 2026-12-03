"""Marcar el gimnasio de un día en su nota diaria (ADR-0025). Datos inventados."""

from datetime import timedelta

import pytest

from lifeos.adapters.filesystem_vault import FilesystemVault
from lifeos.application.coach import CoachSession
from lifeos.application.gym import GymLog
from lifeos.application.tasks import ApplicationError
from lifeos.application.tools import ToolRegistry
from lifeos.domain.habits import read_gym
from lifeos.ports.logs import AuditResult
from lifeos.ports.vault import VaultPath
from tests import config_samples as samples
from tests.application.conftest import WriteNote
from tests.daily_builders import monday_note
from tests.fakes import FakeClock, MemoryAuditLog
from tests.planning_builders import MON, at
from tests.planning_samples import HORARIO

pytestmark = pytest.mark.integration
MONDAY = VaultPath.parse(f"Diario/{MON.isoformat()}.md")


@pytest.fixture
def audit() -> MemoryAuditLog:
    return MemoryAuditLog()


@pytest.fixture
def gym(vault: FilesystemVault, audit: MemoryAuditLog, write_note: WriteNote) -> GymLog:
    write_note("_sistema/horario.md", HORARIO)
    clock = FakeClock(at(MON, "19:00"))
    coach = CoachSession(ToolRegistry(vault, samples.effective(), audit, clock), clock)
    return GymLog(vault, coach, clock, audit)


def test_marking_today_creates_the_daily_note_and_audits(
    gym: GymLog, vault: FilesystemVault, audit: MemoryAuditLog
) -> None:
    assert gym.mark(None, went=True) == MON
    assert read_gym(vault.read(MONDAY).text) is True
    assert [(r.actor, r.action, r.target, r.result) for r in audit.records] == [
        ("propietario", "registrar_gimnasio", str(MONDAY), AuditResult.INTENTO),
        ("propietario", "registrar_gimnasio", str(MONDAY), AuditResult.OK),
    ]


def test_marking_keeps_the_plan_of_the_day(
    gym: GymLog, vault: FilesystemVault, write_note: WriteNote
) -> None:
    write_note(str(MONDAY), monday_note())
    gym.mark(MON, went=False)
    text = vault.read(MONDAY).text
    assert text.startswith(monday_note().rstrip("\n"))
    assert read_gym(text) is False


def test_a_past_day_can_be_filled_in_but_not_the_future(
    gym: GymLog, vault: FilesystemVault
) -> None:
    yesterday = MON - timedelta(days=1)
    gym.mark(yesterday, went=True)
    assert read_gym(vault.read(VaultPath.parse(f"Diario/{yesterday}.md")).text) is True
    with pytest.raises(ApplicationError, match="futuro"):
        gym.mark(MON + timedelta(days=1), went=True)
    with pytest.raises(ApplicationError, match="año"):
        gym.mark(MON - timedelta(days=400), went=True)
