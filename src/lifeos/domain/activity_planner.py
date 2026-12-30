"""Reparto semanal de actividades repetibles (ADR-0027, planificador.md).

Una actividad (`[frecuencia:: 2-4]`) no se agota: cada semana el código decide cuántas sesiones
recibe y qué días, siempre igual con los mismos datos:

1. **Mínimos.** Por rondas: la primera sesión de todas, luego la segunda… Así nadie se queda sin
   su mínimo por culpa de los extras de otra.
2. **Extras hasta el máximo.** Primero lo más importante; a igual importancia, lo que menos
   sesiones lleva esta semana y, después, lo que hace más tiempo que no se practica.
3. **Olvido.** Cada `FORGOTTEN_DAYS` días sin practicarla, una actividad sube un nivel.

Cada sesión es un solo bloque, como mucho una al día. Los días se eligen para separar las
sesiones, equilibrar la carga y alternar áreas.
"""

from collections import Counter
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

from lifeos.domain.capacity import Interval
from lifeos.domain.day_slots import DaySlots, allowed_days, minutes_between
from lifeos.domain.ids import TaskId
from lifeos.domain.plan import Block, BlockKind, PlanningContext, Unplanned, UnplannedCode
from lifeos.domain.task import DAYS_PER_WEEK, Area, Frequency, Priority, Task

FORGOTTEN_DAYS = 14
PREFERRED_GAP_DAYS = 2  # "hoy sí, mañana no"
_BUDGET_STEP = 60  # la carga de dos días se considera igual si difiere en menos de una hora
_RANK = {Priority.ALTA: 0, Priority.MEDIA: 1, Priority.BAJA: 2}


@dataclass(frozen=True, slots=True)
class ActivityPlan:
    blocks: tuple[Block, ...]
    summary: str  # reparto y actividades que descansan, para la justificación


@dataclass
class _Activity:
    """Una actividad mientras se reparte la semana."""

    task_id: TaskId
    task: Task
    frequency: Frequency
    minutes: int
    idle_days: int
    practiced: frozenset[date]  # sesiones ya hechas, también de semanas anteriores
    count: int  # sesiones de esta semana: hechas más planificadas
    planned: set[date] = field(default_factory=set)
    full: bool = False  # ya no le cabe ninguna sesión más

    @property
    def rank(self) -> int:
        return max(0, _RANK[self.task.priority] - self.idle_days // FORGOTTEN_DAYS)

    def order(self) -> tuple[int, int, int, str, str]:
        return self.rank, self.count, -self.idle_days, self.task.title, self.task_id.value


def _idle_days(task_id: TaskId, context: PlanningContext) -> int:
    """Días sin practicarla al empezar la semana. Si nunca se hizo, cuenta desde la primera
    sesión registrada de cualquier actividad: antes de eso no hay datos."""
    done = context.sessions.get(task_id) or frozenset()
    known = [day for days in context.sessions.values() for day in days]
    if not known:
        return 0
    last = max(done) if done else min(known)
    return max(0, (context.week.days()[0] - last).days)


def _activities(tasks: Mapping[TaskId, Task], context: PlanningContext) -> list[_Activity]:
    found = []
    for task_id, task in tasks.items():
        if task.frequency is None or task.effort is None:
            continue
        found.append(
            _Activity(
                task_id=task_id,
                task=task,
                frequency=task.frequency,
                minutes=task.effort.minutes,
                idle_days=_idle_days(task_id, context),
                practiced=context.sessions.get(task_id, frozenset()),
                count=len(context.done_this_week(task_id)),
                full=task.effort.minutes > context.limits.block_max,
            )
        )
    return found


# --- Elección del día y del hueco ---------------------------------------------------------------


def _slot(day: DaySlots, minutes: int, block_min: int) -> int | None:
    """Primer hueco donde cabe entera, evitando dejar un resto que nadie podría usar."""
    rooms = [(i, minutes_between(*slot) - minutes) for i, slot in enumerate(day.slots)]
    fitting = [(index, left) for index, left in rooms if left >= 0]
    clean = [index for index, left in fitting if left == 0 or left >= block_min]
    return clean[0] if clean else (fitting[0][0] if fitting else None)


def _best_day(
    activity: _Activity,
    days: list[DaySlots],
    areas: Mapping[date, Counter[Area | None]],
    context: PlanningContext,
) -> DaySlots | None:
    used = activity.practiced | activity.planned
    today = context.local_day(context.not_before)
    gap = max(PREFERRED_GAP_DAYS, DAYS_PER_WEEK // activity.frequency.maximum)

    def score(day: DaySlots) -> tuple[int, int, int, int, date]:
        distance = min((abs((day.day - other).days) for other in used), default=gap)
        return (
            -min(distance, gap),
            -(day.budget // _BUDGET_STEP),
            areas[day.day][activity.task.area],
            -day.budget,
            day.day,
        )

    options = [
        day
        for day in allowed_days(activity.task, days, today)
        if day.day not in used
        and day.budget >= activity.minutes
        and _slot(day, activity.minutes, context.limits.block_min) is not None
    ]
    return min(options, key=score, default=None)


def _take(activity: _Activity, day: DaySlots, context: PlanningContext) -> Block:
    index = _slot(day, activity.minutes, context.limits.block_min)
    if index is None:  # pragma: no cover - `_best_day` solo devuelve días con hueco
        raise ValueError(f"{day.day} no tiene hueco")
    start, end = day.slots[index]
    stop: datetime = start + timedelta(minutes=activity.minutes)
    day.slots[index] = (stop, end)
    day.budget -= activity.minutes
    activity.planned.add(day.day)
    activity.count += 1
    interval = Interval(start.astimezone(context.zone), stop.astimezone(context.zone))
    return Block(BlockKind.TRABAJO, activity.task.title, interval, activity.task_id)


# --- Reparto ------------------------------------------------------------------------------------


class _Week:
    def __init__(self, days: list[DaySlots], context: PlanningContext) -> None:
        self._days = days
        self._context = context
        self._areas: dict[date, Counter[Area | None]] = {d.day: Counter() for d in days}
        self.blocks: list[Block] = []

    def give(self, activity: _Activity) -> None:
        """Una sesión más, o la marca como llena si ya no cabe."""
        day = _best_day(activity, self._days, self._areas, self._context)
        if day is None:
            activity.full = True
            return
        self.blocks.append(_take(activity, day, self._context))
        self._areas[day.day][activity.task.area] += 1


def place_activities(
    tasks: Mapping[TaskId, Task], days: list[DaySlots], context: PlanningContext
) -> ActivityPlan:
    """Reparte las actividades en lo que queda libre de `days` (y lo descuenta)."""
    activities = _activities(tasks, context)
    week = _Week(days, context)
    for goal in range(1, DAYS_PER_WEEK + 1):
        for activity in sorted(activities, key=_Activity.order):
            if not activity.full and activity.count < min(goal, activity.frequency.minimum):
                week.give(activity)
    while waiting := [a for a in activities if not a.full and a.count < a.frequency.maximum]:
        week.give(min(waiting, key=_Activity.order))
    return ActivityPlan(tuple(week.blocks), _summary(activities))


def _labels(activities: list[_Activity]) -> dict[TaskId, str]:
    """«Inglés: sesión de práctica» → «Inglés», salvo que dos actividades compartan el inicio."""
    short = {a.task_id: a.task.title.split(":")[0].strip() for a in activities}
    repeated = Counter(short.values())
    return {
        a.task_id: short[a.task_id] if repeated[short[a.task_id]] == 1 else a.task.title
        for a in activities
    }


def _summary(activities: list[_Activity]) -> str:
    if not activities:
        return ""
    labels = _labels(activities)
    ordered = sorted(activities, key=lambda a: (-a.count, a.task.title))
    given = ", ".join(f"{labels[a.task_id]} {a.count}" for a in ordered if a.count)
    resting = ", ".join(labels[a.task_id] for a in ordered if not a.count)
    text = f"Sesiones por actividad: {given or 'ninguna'}."
    return f"{text} Descansan esta semana: {resting}." if resting else text


def missing_minimums(
    tasks: Mapping[TaskId, Task], context: PlanningContext, blocks: Iterable[Block]
) -> list[Unplanned]:
    """Actividades que no llegan a su mínimo, o cuya sesión no cabe en un bloque."""
    days: dict[TaskId, set[date]] = {}
    for block in blocks:
        if block.task_id is not None:
            days.setdefault(block.task_id, set()).add(context.local_day(block.interval.start))
    found = []
    for task_id, task in tasks.items():
        if task.frequency is None or task.effort is None:
            continue
        minutes, minimum = task.effort.minutes, task.frequency.minimum
        if minutes > context.limits.block_max:
            code = UnplannedCode.NO_DIVISIBLE
            reason = f"la sesión supera el bloque máximo ({context.limits.block_max} min)"
            found.append(Unplanned(task_id, task.title, minutes, code, reason, "Acorta la sesión"))
            continue
        count = len(days.get(task_id, set()) | context.done_this_week(task_id))
        if count < minimum:
            found.append(
                Unplanned(
                    task_id,
                    task.title,
                    (minimum - count) * minutes,
                    UnplannedCode.SIN_CAPACIDAD,
                    f"caben {count} de {minimum} sesiones mínimas",
                    "Baja su frecuencia mínima o sube foco_max_dia",
                )
            )
    return found
