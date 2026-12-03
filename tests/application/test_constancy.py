"""Constancia: tareas completadas y gimnasio por día, con el pasado reconstruido (ADR-0025).

Datos inventados.
"""

from datetime import date, timedelta

import pytest

from lifeos.adapters.filesystem_vault import FilesystemVault
from lifeos.application.constancy import MAX_DAYS, constancy
from tests.application.conftest import WriteNote

pytestmark = pytest.mark.integration
TODAY = date(2026, 11, 20)
TASKS = (
    "- [x] Informe [id:: t-aaaaaa] [area:: universidad] ✅ 2026-11-18\n"
    "- [x] Lab [id:: t-bbbbbb] [area:: universidad] ✅ 2026-11-18\n"
    "- [x] Sin id ✅ 2026-11-19\n"
    "- [x] Hecha sin fecha [id:: t-cccccc]\n"
    "- [ ] Pendiente [id:: t-dddddd]\n"
    "- [x] Muy vieja [id:: t-eeeeee] ✅ 2025-01-01\n"
)
CLOSING_17 = (
    "---\ntipo: diario\n---\n\n## Cierre\n"
    "- 21:00 — hecha: t-cccccc\n"
    "- 21:00 — no realizada: t-dddddd (propuesta de reubicación al Jefe)\n"
)
CLOSING_18 = "## Cierre\n- 21:00 — hecha: t-aaaaaa\n- 21:00 — ya hecha: t-bbbbbb (casilla)\n"


@pytest.fixture
def seeded(write_note: WriteNote) -> None:
    write_note("01-Universidad/redes.md", TASKS)
    write_note("Archivo/01-Universidad/viejo.md", "- [x] Archivada [id:: t-ffffff] ✅ 2026-11-19\n")
    write_note("Diario/2026-11-17.md", CLOSING_17 + "\n## Hábitos\n- [gimnasio:: sí]\n")
    write_note("Diario/2026-11-18.md", CLOSING_18)
    write_note("Diario/2026-11-19.md", "## Hábitos\n- [gimnasio:: no]\n")
    write_note("Diario/notas sueltas.md", "## Cierre\n- hecha: t-aaaaaa\n")  # no es un día


@pytest.mark.usefixtures("seeded")
def test_counts_completed_tasks_per_day_without_double_counting(vault: FilesystemVault) -> None:
    result = constancy(vault, TODAY, days=7)
    by_day = {d.day: d for d in result.days}
    assert [d.day for d in result.days] == [TODAY - timedelta(days=i) for i in range(6, -1, -1)]
    assert by_day[date(2026, 11, 17)].tasks == 1  # reconstruido desde ## Cierre
    # ✅ y cierre de las mismas tareas: no se suman dos veces.
    assert by_day[date(2026, 11, 18)].tasks == 2
    assert by_day[date(2026, 11, 19)].tasks == 2  # una sin id y una archivada
    assert by_day[date(2026, 11, 20)].tasks == 0
    assert (result.start, result.end) == (date(2026, 11, 14), TODAY)


@pytest.mark.usefixtures("seeded")
def test_reads_the_gym_of_each_day(vault: FilesystemVault) -> None:
    by_day = {d.day: d.gym for d in constancy(vault, TODAY, days=7).days}
    assert by_day[date(2026, 11, 17)] is True
    assert by_day[date(2026, 11, 19)] is False
    assert by_day[date(2026, 11, 18)] is None


def test_the_window_is_bounded(vault: FilesystemVault) -> None:
    assert len(constancy(vault, TODAY, days=MAX_DAYS + 50).days) == MAX_DAYS
    assert len(constancy(vault, TODAY, days=0).days) == 1
