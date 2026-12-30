"""Casilla de completar, constancia y gimnasio en la web (ADR-0025).

- `POST /api/tareas/{id}/completar` y `.../reabrir`: la casilla del propietario. Inmediata y
  reversible, auditada como `propietario`.
- `GET /api/constancia?dias=N`: tareas completadas y gimnasio por día (solo lectura).
- `POST /api/gimnasio`: marca si fuiste al gimnasio hoy (o un día pasado).

Sesión, CSRF, Host y Origin los aplica el middleware (SEC-11).
"""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Path, Query, Request
from fastapi.responses import JSONResponse

from lifeos.application.constancy import MAX_DAYS, Constancy, constancy
from lifeos.application.gym import GymLog
from lifeos.application.task_completion import TaskCompletion
from lifeos.domain.errors import ValidationError
from lifeos.domain.ids import TaskId
from lifeos.web import serialize
from lifeos.web.errors import ok
from lifeos.web.runtime import WebRuntime, coach, vault
from lifeos.web.schemas import GymIn

router = APIRouter(prefix="/api")
type Json = dict[str, object]
TASK_ID_CHARS = 12


def _web(request: Request) -> WebRuntime:
    web: WebRuntime = request.app.state.web
    return web


def _completion(web: WebRuntime) -> TaskCompletion:
    runtime = web.base
    return TaskCompletion(vault(runtime), coach(runtime), runtime.clock, runtime.audit_log)


def _day(text: str | None) -> date | None:
    if text is None:
        return None
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise ValidationError("dia", text, "se espera AAAA-MM-DD") from None


type TaskIdText = Annotated[str, Path(max_length=TASK_ID_CHARS)]


@router.post("/tareas/{task_id}/completar")
def completar(request: Request, task_id: TaskIdText) -> JSONResponse:
    web = _web(request)
    with web.writing():
        located = _completion(web).complete(TaskId(task_id))
    done = frozenset({TaskId(task_id)}) if located.task.frequency else frozenset[TaskId]()
    return ok(serialize.task(located, done))


@router.post("/tareas/{task_id}/reabrir")
def reabrir(request: Request, task_id: TaskIdText) -> JSONResponse:
    web = _web(request)
    with web.writing():
        located = _completion(web).reopen(TaskId(task_id))
    return ok(serialize.task(located))


def serialize_constancy(result: Constancy) -> Json:
    return {
        "start": result.start.isoformat(),
        "end": result.end.isoformat(),
        "days": [{"day": d.day.isoformat(), "tasks": d.tasks, "gym": d.gym} for d in result.days],
    }


@router.get("/constancia")
def constancia(
    request: Request, dias: Annotated[int, Query(ge=1, le=MAX_DAYS)] = MAX_DAYS
) -> JSONResponse:
    runtime = _web(request).base
    today = coach(runtime).today()
    return ok(serialize_constancy(constancy(vault(runtime), today, days=dias)))


@router.post("/gimnasio")
def gimnasio(request: Request, body: GymIn) -> JSONResponse:
    web = _web(request)
    runtime = web.base
    with web.writing():
        day = GymLog(vault(runtime), coach(runtime), runtime.clock, runtime.audit_log).mark(
            _day(body.dia), went=body.fue
        )
    return ok({"day": day.isoformat(), "gym": body.fue})
