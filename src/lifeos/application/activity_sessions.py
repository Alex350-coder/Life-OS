"""Leer y registrar las sesiones de actividades en `Diario/` (ADR-0027)."""

from datetime import date

from lifeos.domain.ids import TaskId
from lifeos.domain.plan_note import daily_path
from lifeos.domain.sessions import read_sessions, with_session
from lifeos.ports.vault import NoteNotFoundError, VaultPath, VaultStore


def sessions_on(vault: VaultStore, day: date) -> frozenset[TaskId]:
    try:
        return read_sessions(vault.read(VaultPath.parse(daily_path(day))).text)
    except NoteNotFoundError:
        return frozenset()


def write_session(vault: VaultStore, day: date, task_id: TaskId, *, done: bool) -> None:
    """Pone o quita la sesión de ese día. Si ya estaba así, no escribe."""
    path = VaultPath.parse(daily_path(day))
    try:
        snapshot = vault.read(path)
    except NoteNotFoundError:
        if done:
            vault.write(path, with_session(None, day, task_id, done=True), expected=None)
        return
    text = with_session(snapshot.text, day, task_id, done=done)
    if text != snapshot.text:
        vault.write(path, text, expected=snapshot.version)
