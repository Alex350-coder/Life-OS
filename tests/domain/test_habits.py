"""Gimnasio en la nota diaria: `## Hábitos` con `- [gimnasio:: sí|no]` (ADR-0025)."""

from datetime import date

import pytest

from lifeos.domain.habits import read_gym, with_gym
from lifeos.domain.task_line import parse_task_line

pytestmark = pytest.mark.unit
DAY = date(2026, 11, 2)
PLAN = "---\ntipo: diario\n---\n\n# Plan del día\n\n## Trabajo\n- 08:00–09:00 · Leer\n\n## Cierre\n"


def test_a_missing_note_is_created_with_only_the_habit() -> None:
    text = with_gym(None, DAY, went=True)
    assert text == "---\ntipo: diario\nfecha: 2026-11-02\n---\n\n## Hábitos\n- [gimnasio:: sí]\n"
    assert read_gym(text) is True


def test_the_section_is_added_at_the_end_without_touching_the_rest() -> None:
    text = with_gym(PLAN, DAY, went=False)
    assert text.startswith(PLAN)
    assert text.endswith("## Cierre\n\n## Hábitos\n- [gimnasio:: no]\n")
    assert read_gym(text) is False


def test_marking_again_replaces_the_value_in_place() -> None:
    first = with_gym(PLAN, DAY, went=False)
    again = with_gym(first, DAY, went=True)
    assert again == first.replace("[gimnasio:: no]", "[gimnasio:: sí]")
    assert again.count("gimnasio") == 1


def test_other_habit_lines_are_kept() -> None:
    text = PLAN + "\n## Hábitos\n- leer 10 páginas\n"
    updated = with_gym(text, DAY, went=True)
    assert "- leer 10 páginas\n- [gimnasio:: sí]" in updated


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        (PLAN, None),
        ("## Hábitos\n- [gimnasio:: Sí]\n", True),
        ("## Hábitos\n- [gimnasio:: si]\n", True),
        ("## Hábitos\n- [gimnasio:: no]\n", False),
        ("## Hábitos\n- [gimnasio:: quizá]\n", None),
        ("## Otra\n- [gimnasio:: sí]\n", None),  # solo cuenta dentro de ## Hábitos
    ],
)
def test_read_gym(text: str, expected: bool | None) -> None:
    assert read_gym(text) is expected


def test_the_habit_line_is_not_a_task() -> None:
    assert parse_task_line("- [gimnasio:: sí]") is None
