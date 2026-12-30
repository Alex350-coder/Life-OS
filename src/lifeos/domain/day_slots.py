"""Huecos y presupuesto que quedan en cada día mientras se construye una propuesta."""

from dataclasses import dataclass
from datetime import UTC, date, datetime

from lifeos.domain.plan import PlanningContext
from lifeos.domain.task import Task


@dataclass
class DaySlots:
    """Estado mutable de una propuesta en construcción (no sale de los planificadores)."""

    day: date
    budget: int
    slots: list[tuple[datetime, datetime]]  # huecos libres en UTC, ordenados


def open_days(context: PlanningContext) -> list[DaySlots]:
    return [
        DaySlots(
            day=capacity.day,
            budget=capacity.budget_minutes,
            slots=[(i.start.astimezone(UTC), i.end.astimezone(UTC)) for i in capacity.free],
        )
        for capacity in context.days
    ]


def allowed_days(task: Task, days: list[DaySlots], today: date) -> list[DaySlots]:
    """Antes de la fecha límite primero; el propio día solo si hace falta; nunca después."""
    if task.due is None or task.due < today:
        return days
    return [d for d in days if d.day < task.due] + [d for d in days if d.day == task.due]


def minutes_between(start: datetime, end: datetime) -> int:
    return int((end - start).total_seconds()) // 60
