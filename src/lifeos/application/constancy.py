"""Constancia por día: tareas completadas y gimnasio (ADR-0025). Solo lectura.

- **Tareas:** las tareas distintas completadas ese día. Se juntan tres fuentes:
  - la fecha ✅ de cada tarea, activa o archivada;
  - las «hecha: t-…» del `## Cierre` de la nota de ese día, que reconstruyen el pasado.
  - las sesiones de actividades de `## Sesiones` de ese día (ADR-0027).
  Una tarea que aparece en varias solo cuenta una vez.
- **Gimnasio:** `- [gimnasio:: sí|no]` de `## Hábitos` en la nota del día; None si no se marcó.
"""

import re
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta

from lifeos.application.tasks import TaskQuery, query_tasks
from lifeos.domain.adaptive_load import CLOSING_SECTION
from lifeos.domain.habits import read_gym
from lifeos.domain.sections import section_lines
from lifeos.domain.sessions import read_sessions
from lifeos.ports.vault import VaultPath, VaultStore

MAX_DAYS = 371  # 53 semanas: lo que cabe en el gráfico
DAILY_ROOT = VaultPath.parse("Diario")
_DAILY_NAME = re.compile(r"Diario/(\d{4}-\d{2}-\d{2})\.md")
_DONE_IN_CLOSING = re.compile(r"\bhecha: (t-[a-z0-9]+)")


@dataclass(frozen=True, slots=True)
class DayRecord:
    day: date
    tasks: int
    gym: bool | None


@dataclass(frozen=True, slots=True)
class Constancy:
    start: date
    end: date
    days: tuple[DayRecord, ...]


def _daily_notes(vault: VaultStore, start: date, end: date) -> dict[date, str]:
    notes: dict[date, str] = {}
    for path in vault.list_notes(DAILY_ROOT):
        match = _DAILY_NAME.fullmatch(str(path))
        if match is None:
            continue
        try:
            day = date.fromisoformat(match[1])
        except ValueError:
            continue
        if start <= day <= end:
            notes[day] = vault.read(path).text
    return notes


def constancy(vault: VaultStore, today: date, *, days: int = MAX_DAYS) -> Constancy:
    count = max(1, min(days, MAX_DAYS))
    start = today - timedelta(days=count - 1)
    done: dict[date, set[str]] = defaultdict(set)
    for item in query_tasks(vault, TaskQuery(include_archived=True)):
        completed = item.task.completed
        if completed is not None and start <= completed <= today:
            key = str(item.task.id) if item.task.id is not None else f"{item.path}:{item.index}"
            done[completed].add(key)
    notes = _daily_notes(vault, start, today)
    for day, text in notes.items():
        done[day].update(str(task_id) for task_id in read_sessions(text))
        for line in section_lines(text, CLOSING_SECTION) or ():
            done[day].update(_DONE_IN_CLOSING.findall(line))
    records = tuple(
        DayRecord(
            day=day,
            tasks=len(done.get(day, ())),
            gym=read_gym(notes[day]) if day in notes else None,
        )
        for day in (start + timedelta(days=i) for i in range(count))
    )
    return Constancy(start=start, end=today, days=records)
