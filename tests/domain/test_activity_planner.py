"""Planificador semanal de actividades repetibles (ADR-0027). Datos inventados."""

from collections import Counter
from collections.abc import Mapping
from dataclasses import replace
from datetime import date, time, timedelta
from itertools import pairwise

import pytest

from lifeos.domain.adjustments import Adjustment, AdjustmentKind
from lifeos.domain.errors import ValidationError
from lifeos.domain.heuristic import propose, unplanned_after
from lifeos.domain.horario_note import parse_horario
from lifeos.domain.ids import TaskId
from lifeos.domain.plan import ConflictCode, PlanningContext, PlanProposal, UnplannedCode
from lifeos.domain.plan_validator import validate_plan
from lifeos.domain.replan import adjust_context
from lifeos.domain.schedule import TimeRange
from lifeos.domain.task import Frequency, Task
from tests.planning_builders import FRI, MON, TUE, WED, WEEK, at, context, task, tid, work

pytestmark = pytest.mark.unit

HORARIO = """---
tipo: horario
zona: America/Lima
---
## Límites
- [foco_max_dia:: 2h] [libre_min_dia:: 1h] [margen:: 15%]
- [bloque_minimo:: 30m] [bloque_maximo:: 90m]

## Disponibilidad
- lun-dom 08:00–20:00

## Compromisos fijos

## Tiempo protegido
- lun-dom 08:30–12:00 · Proyectos
"""


def activity(
    task_id: str, frequency: str, *, effort: str = "1h", priority: str = "media", title: str = ""
) -> Task:
    return task(
        f"- [ ] {title or task_id} [id:: {task_id}] [area:: carrera] [esfuerzo:: {effort}] "
        f"[prioridad:: {priority}] [frecuencia:: {frequency}]"
    )


def ctx(*tasks: Task, done: Mapping[TaskId, frozenset[date]] | None = None) -> PlanningContext:
    return replace(context(*tasks, horario=HORARIO), sessions=done or {})


def counts(proposal: PlanProposal) -> Counter[str]:
    return Counter(str(b.task_id) for b in proposal.work_blocks())


def days_of(proposal: PlanProposal, task_id: str) -> list[date]:
    return sorted(
        b.interval.start.date() for b in proposal.work_blocks() if str(b.task_id) == task_id
    )


# --- Formato ----------------------------------------------------------------------------------


@pytest.mark.parametrize(("text", "expected"), [("3", (3, 3)), ("2-4", (2, 4)), ("0–1", (0, 1))])
def test_frequency_is_parsed(text: str, expected: tuple[int, int]) -> None:
    value = Frequency.parse(text)
    assert (value.minimum, value.maximum) == expected


@pytest.mark.parametrize("text", ["", "0", "5-2", "8", "1-8", "diario", "-1"])
def test_invalid_frequency_is_rejected(text: str) -> None:
    with pytest.raises(ValidationError):
        Frequency.parse(text)


def test_an_activity_cannot_depend_on_a_task() -> None:
    with pytest.raises(ValidationError):
        task("- [ ] X [id:: t-aaaaaa] [frecuencia:: 1] [depende:: t-bbbbbb]")


# --- Reparto ----------------------------------------------------------------------------------


def test_sessions_repeat_up_to_the_maximum_on_different_days() -> None:
    result = propose(ctx(activity("t-aaaaaa", "1-3")))
    days = days_of(result, "t-aaaaaa")
    assert len(days) == len(set(days)) == 3
    assert all((b - a).days >= 2 for a, b in pairwise(days))


def test_each_session_is_one_unbroken_block() -> None:
    result = propose(ctx(activity("t-aaaaaa", "3", effort="1.5h")))
    assert [b.interval.minutes for b in result.work_blocks()] == [90, 90, 90]


def test_everyone_reaches_the_minimum_before_anyone_gets_extras() -> None:
    # 14 h a la semana. Los mínimos suman 11; la importante se lleva después lo que sobra.
    many = [activity(f"t-bbbbb{n}", "2-3") for n in range(2, 6)]
    result = propose(ctx(activity("t-aaaaaa", "3-6", priority="alta"), *many))
    found = counts(result)
    assert found["t-aaaaaa"] >= 5  # el reparto no intercambia sesiones ya puestas
    assert all(found[str(t.id)] >= 2 for t in many)
    assert not result.unplanned


def test_the_one_left_out_comes_back_first_the_next_week() -> None:
    # Con hueco para una sola opcional más, gana la que lleva más tiempo sin practicarse.
    fillers = [activity(f"t-bbbbb{n}", "6") for n in (2, 3)]
    pair = (activity("t-cccccc", "0-1", title="A"), activity("t-dddddd", "0-1", title="B"))
    extra = activity("t-eeeeee", "1", title="C")
    done = {
        tid("t-cccccc"): frozenset({MON - timedelta(days=2)}),
        tid("t-dddddd"): frozenset({MON - timedelta(days=9)}),
    }
    found = counts(propose(ctx(*fillers, *pair, extra, done=done)))
    assert (found["t-cccccc"], found["t-dddddd"]) == (0, 1)


def test_a_forgotten_activity_gains_importance() -> None:
    fillers = [activity(f"t-bbbbb{n}", "6") for n in (2, 3)]
    low = activity("t-cccccc", "0-1", priority="baja")
    rivals = [activity("t-dddddd", "0-1"), activity("t-eeeeee", "1")]
    recent = {t: frozenset({MON - timedelta(days=1)}) for t in (tid("t-dddddd"), tid("t-eeeeee"))}
    forgotten = {**recent, tid("t-cccccc"): frozenset({MON - timedelta(days=20)})}
    assert counts(propose(ctx(*fillers, low, *rivals, done=forgotten)))["t-cccccc"] == 1


def test_a_missing_minimum_is_reported_not_hidden() -> None:
    result = propose(ctx(*[activity(f"t-bbbbb{n}", "7") for n in (2, 3, 4)]))
    assert result.unplanned
    assert {u.code for u in result.unplanned} == {UnplannedCode.SIN_CAPACIDAD}


def test_a_session_longer_than_the_maximum_block_is_reported() -> None:
    result = propose(ctx(activity("t-aaaaaa", "0-1", effort="2h")))
    assert [u.code for u in result.unplanned] == [UnplannedCode.NO_DIVISIBLE]


def test_sessions_done_this_week_count() -> None:
    done = {tid("t-aaaaaa"): frozenset({MON})}
    result = propose(ctx(activity("t-aaaaaa", "2"), done=done))
    assert len(days_of(result, "t-aaaaaa")) == 1
    assert MON not in days_of(result, "t-aaaaaa")


def test_one_off_tasks_go_first_and_the_plan_is_valid_and_repeatable() -> None:
    one_off = task("- [ ] Informe [id:: t-ffffff] [area:: carrera] [esfuerzo:: 3h] 📅 2026-11-04")
    plan_context = ctx(one_off, *[activity(f"t-bbbbb{n}", "2-5") for n in range(2, 6)])
    first, second = propose(plan_context), propose(plan_context)
    assert first == second
    assert validate_plan(first, plan_context) == ()
    assert sum(b.interval.minutes for b in first.work_blocks() if b.task_id == one_off.id) == 180


def test_the_justification_explains_the_split_and_who_rests() -> None:
    fillers = [activity(f"t-bbbbb{n}", "7", title=f"Base {n}") for n in (2, 3)]
    result = propose(ctx(*fillers, activity("t-cccccc", "0-1", title="Historia: sesión")))
    assert "Base 2 7" in result.justification
    assert "Descansan esta semana: Historia" in result.justification


# --- Validación -------------------------------------------------------------------------------


def _codes(plan_context: PlanningContext, *blocks: object) -> set[ConflictCode]:
    base = propose(ctx())
    proposal = replace(base, week=WEEK, blocks=(*base.blocks, *blocks))  # type: ignore[arg-type]
    return {c.code for c in validate_plan(proposal, plan_context)}


def test_validator_limits_sessions_per_week_and_minutes_per_day() -> None:
    plan_context = ctx(activity("t-aaaaaa", "1-2"))
    ok = [work(d, "13:00–14:00", "t-aaaaaa") for d in (MON, WED)]
    assert _codes(plan_context, *ok) == set()
    third = work(FRI, "13:00–14:00", "t-aaaaaa")
    assert _codes(plan_context, *ok, third) == {ConflictCode.EXCEDE_FRECUENCIA}
    twice = work(MON, "15:00–16:00", "t-aaaaaa")
    assert _codes(plan_context, ok[0], twice) == {ConflictCode.EXCEDE_ESFUERZO}


def test_validator_counts_sessions_already_done() -> None:
    plan_context = ctx(activity("t-aaaaaa", "1"), done={tid("t-aaaaaa"): frozenset({MON})})
    block = work(TUE, "13:00–14:00", "t-aaaaaa")
    assert _codes(plan_context, block) == {ConflictCode.EXCEDE_FRECUENCIA}


def test_unplanned_after_reports_only_missing_minimums() -> None:
    plan_context = ctx(activity("t-aaaaaa", "2-4"), activity("t-bbbbbb", "0-2"))
    unplanned, _ = unplanned_after(plan_context, [work(MON, "13:00–14:00", "t-aaaaaa")])
    assert [(str(u.task_id), u.minutes) for u in unplanned] == [("t-aaaaaa", 60)]


def test_validator_rejects_a_second_session_on_a_day_already_done() -> None:
    plan_context = ctx(activity("t-aaaaaa", "1-3"), done={tid("t-aaaaaa"): frozenset({MON})})
    block = work(MON, "13:00–14:00", "t-aaaaaa")
    assert _codes(plan_context, block) == {ConflictCode.EXCEDE_FRECUENCIA}


@pytest.mark.parametrize("missed", [False, True])
def test_replanning_midday_counts_todays_session_unless_it_was_missed(missed: bool) -> None:
    schedule = parse_horario(HORARIO)
    base = context(activity("t-aaaaaa", "7"), horario=HORARIO, now=at(MON, "13:30"))
    past = work(MON, "13:00–14:00", "t-aaaaaa")
    lost = Adjustment(
        MON,
        time(13, 20),
        AdjustmentKind.BLOQUE_PERDIDO,
        TimeRange.parse("13:00–14:00"),
        tid("t-aaaaaa"),
    )
    adjusted = adjust_context(base, schedule, history=[past], adjustments=[lost] if missed else [])
    assert (MON in days_of(propose(adjusted), "t-aaaaaa")) is missed
