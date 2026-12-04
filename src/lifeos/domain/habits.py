"""Gimnasio en la nota diaria (ADR-0025): solo sí o no, en `## Hábitos`.

La línea es `- [gimnasio:: sí]` o `- [gimnasio:: no]`, un campo en línea que Obsidian entiende y que
no es una tarea. No guarda rutinas, pesos ni duración: no es un dato de Salud
(`evaluacion-privacidad-salud-finanzas.md`). Las demás líneas de la sección se conservan.
"""

import re
from datetime import date

from lifeos.domain.note import append_line, insert_line, replace_line, split_lines
from lifeos.domain.sections import find_section, section_insert_index, section_lines

HABITS_HEADING = "Hábitos"
_GYM_RE = re.compile(r"\s*[-*+]\s+\[gimnasio::\s*(?P<value>[^\]]*?)\s*\]\s*", re.IGNORECASE)
_VALUES = {"sí": True, "si": True, "no": False}


def _gym_line(went: bool) -> str:
    return f"- [gimnasio:: {'sí' if went else 'no'}]"


def read_gym(text: str) -> bool | None:
    """True o False si el día lo tiene marcado; None si no hay nada (o no es sí ni no)."""
    for line in (section_lines(text, HABITS_HEADING) or ())[1:]:
        match = _GYM_RE.fullmatch(line)
        if match is not None:
            return _VALUES.get(match["value"].casefold())
    return None


def _new_note(day: date, went: bool) -> str:
    return (
        f"---\ntipo: diario\nfecha: {day.isoformat()}\n---\n\n"
        f"## {HABITS_HEADING}\n{_gym_line(went)}\n"
    )


def with_gym(text: str | None, day: date, *, went: bool) -> str:
    """La nota con el gimnasio de ese día marcado; crea la nota o la sección si faltan."""
    if text is None:
        return _new_note(day, went)
    span = find_section(text, HABITS_HEADING)
    if span is None:
        if split_lines(text) and split_lines(text)[-1].strip():
            text = append_line(text, "")
        return append_line(append_line(text, f"## {HABITS_HEADING}"), _gym_line(went))
    lines = split_lines(text)
    for index in range(span.heading_index + 1, span.end):
        if _GYM_RE.fullmatch(lines[index]):
            return replace_line(text, index, _gym_line(went))
    return insert_line(text, section_insert_index(text, span), _gym_line(went))
