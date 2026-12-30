"""Casilla de completar, constancia y gimnasio en la web (ADR-0025, SEC-11). Datos inventados."""

import pytest

from tests.planning_builders import NOW
from tests.web.conftest import ORIGIN, Web

pytestmark = [pytest.mark.integration, pytest.mark.security]
TODAY = NOW.date()
TASKS_NOTE = "01-Universidad/redes.md"


def _line(web: Web, task_id: str) -> str:
    return next(line for line in web.note(TASKS_NOTE).splitlines() if task_id in line)


def test_complete_and_reopen_a_task(web: Web) -> None:
    csrf = web.login()
    before = web.note(TASKS_NOTE)

    done = web.post("/api/tareas/t-aaaaaa/completar", {}, csrf)
    assert done.status_code == 200, done.text  # type: ignore[attr-defined]
    task = done.json()["data"]  # type: ignore[attr-defined]
    assert (task["status"], task["completed"]) == ("completada", TODAY.isoformat())
    assert _line(web, "t-aaaaaa").endswith(f"✅ {TODAY.isoformat()}")

    reopened = web.post("/api/tareas/t-aaaaaa/reabrir", {}, csrf)
    assert reopened.status_code == 200, reopened.text  # type: ignore[attr-defined]
    assert reopened.json()["data"]["completed"] is None  # type: ignore[attr-defined]
    assert web.note(TASKS_NOTE) == before


def test_unknown_or_malformed_task_ids_are_rejected(web: Web) -> None:
    csrf = web.login()
    assert web.post("/api/tareas/t-zzzzzz/completar", {}, csrf).status_code == 409  # type: ignore[attr-defined]
    assert web.post("/api/tareas/no-es-un-id/completar", {}, csrf).status_code == 422  # type: ignore[attr-defined]


def test_mark_gym_and_read_constancy(web: Web) -> None:
    csrf = web.login()
    marked = web.post("/api/gimnasio", {"fue": True}, csrf)
    assert marked.status_code == 200, marked.text  # type: ignore[attr-defined]
    assert marked.json()["data"] == {"day": TODAY.isoformat(), "gym": True}  # type: ignore[attr-defined]
    web.post("/api/tareas/t-bbbbbb/completar", {}, csrf)

    response = web.client.get("/api/constancia", params={"dias": 7})
    assert response.status_code == 200, response.text
    data = response.json()["data"]
    assert data["end"] == TODAY.isoformat() and len(data["days"]) == 7
    assert data["days"][-1] == {"day": TODAY.isoformat(), "tasks": 1, "gym": True}
    assert data["days"][0]["gym"] is None


def test_gym_rejects_the_future_and_unknown_fields(web: Web) -> None:
    csrf = web.login()
    future = web.post("/api/gimnasio", {"fue": True, "dia": "2099-01-01"}, csrf)
    assert future.status_code == 409  # type: ignore[attr-defined]
    assert web.post("/api/gimnasio", {"fue": "sí"}, csrf).status_code == 422  # type: ignore[attr-defined]
    assert web.post("/api/gimnasio", {"fue": True, "rutina": "pecho"}, csrf).status_code == 422  # type: ignore[attr-defined]


@pytest.mark.parametrize(
    "path", ["/api/tareas/t-aaaaaa/completar", "/api/tareas/t-aaaaaa/reabrir", "/api/gimnasio"]
)
def test_writes_require_session_and_csrf(web: Web, path: str) -> None:
    assert web.client.post(path, json={"fue": True}, headers={"Origin": ORIGIN}).status_code in (
        401,
        403,
    )
    web.login()
    assert web.client.post(path, json={"fue": True}, headers={"Origin": ORIGIN}).status_code == 403


def test_constancy_requires_a_session_and_bounds_the_window(web: Web) -> None:
    assert web.client.get("/api/constancia").status_code == 401
    web.login()
    assert web.client.get("/api/constancia", params={"dias": 0}).status_code == 422
    assert web.client.get("/api/constancia", params={"dias": 999}).status_code == 422


def test_the_box_of_an_activity_marks_today_and_leaves_it_open(web: Web) -> None:
    csrf = web.login()
    note = web.vault / TASKS_NOTE
    text = note.read_text(encoding="utf-8")
    line = next(item for item in text.splitlines() if "t-bbbbbb" in item)
    note.write_text(text.replace(line, f"{line} [frecuencia:: 2-3]"), encoding="utf-8")

    def listed() -> dict[str, object]:
        tasks = web.client.get("/api/tareas").json()["data"]
        found: dict[str, object] = next(t for t in tasks if t["id"] == "t-bbbbbb")
        return found

    done = web.post("/api/tareas/t-bbbbbb/completar", {}, csrf)
    task = done.json()["data"]  # type: ignore[attr-defined]
    assert (task["status"], task["frequency"], task["done_today"]) == ("propuesta", "2-3", True)
    assert listed()["done_today"] is True
    web.post("/api/tareas/t-bbbbbb/reabrir", {}, csrf)
    assert listed()["done_today"] is False
