"""Sesiones de actividades en la nota diaria (ADR-0027): `- [sesion:: t-xxxxxx]` en `## Sesiones`.

Una línea por actividad practicada ese día. La actividad sigue abierta en su nota: completar una
sesión no la termina. Las demás líneas de la nota se conservan.
"""

import re
from datetime import date

from lifeos.domain.errors import ValidationError
from lifeos.domain.ids import TaskId
from lifeos.domain.note import append_line, insert_line, remove_line, split_lines
from lifeos.domain.sections import find_section, section_insert_index, section_lines

SESSIONS_HEADING = "Sesiones"
_SESSION_RE = re.compile(r"\s*[-*+]\s+\[sesion::\s*(?P<id>[^\]]*?)\s*\]\s*", re.IGNORECASE)


def _session_id(line: str) -> TaskId | None:
    match = _SESSION_RE.fullmatch(line)
    if match is None:
        return None
    try:
        return TaskId(match["id"])
    except ValidationError:
        return None  # línea editada a mano con un id roto: no es una sesión


def read_sessions(text: str) -> frozenset[TaskId]:
    lines = (section_lines(text, SESSIONS_HEADING) or ())[1:]
    return frozenset(found for line in lines if (found := _session_id(line)) is not None)


def _add(text: str, line: str) -> str:
    span = find_section(text, SESSIONS_HEADING)
    if span is not None:
        return insert_line(text, section_insert_index(text, span), line)
    lines = split_lines(text)
    if lines and lines[-1].strip():
        text = append_line(text, "")
    return append_line(append_line(text, f"## {SESSIONS_HEADING}"), line)


def with_session(text: str | None, day: date, task_id: TaskId, *, done: bool) -> str:
    """La nota con (o sin) la sesión de ese día; crea la nota o la sección si faltan."""
    if text is None:
        text = f"---\ntipo: diario\nfecha: {day.isoformat()}\n---\n"
    if done:
        return text if task_id in read_sessions(text) else _add(text, f"- [sesion:: {task_id}]")
    span = find_section(text, SESSIONS_HEADING)
    if span is None:
        return text
    lines = split_lines(text)
    for index in range(span.end - 1, span.heading_index, -1):
        if _session_id(lines[index]) == task_id:
            text = remove_line(text, index)
    return text
