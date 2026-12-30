// Casillas para completar las tareas de hoy (ADR-0025). Datos inventados; API falsa.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Task } from "../api/types";
import { briefing, fail, installFakeApi, ok } from "../test/fakeApi";
import { crearCoach } from "./ventanas/coach";
import { casillaTarea, tareasDelDia } from "./ventanas/hoy-tareas";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

/** Montada en el documento, como en la página: una casilla desconectada no dispara «change». */
function coachMontado(refrescar: () => void = () => undefined) {
  const w = crearCoach(refrescar);
  document.body.append(w.el);
  w.open();
  return w;
}

function tarea(over: Partial<Task>): Task {
  return { id: "t-aaaaaa", title: "Informe de redes", status: "programada", area: "universidad", effort: "2h", progress: null, priority: "alta", due: null, scheduled: null, completed: null, frequency: null, done_today: false, path: "01-Universidad/redes.md", archived: false, ...over };
}

const PLAN = tarea({});
const VENCE = tarea({ id: "t-bbbbbb", title: "Pagar luz", due: "2026-11-02", area: "cotidiano" });
const HECHA = tarea({ id: "t-cccccc", title: "Ya hecha", due: "2026-11-02", status: "completada", completed: "2026-11-02" });
const OTRA = tarea({ id: "t-dddddd", title: "Otro día", due: "2026-11-09" });
const CANCELADA = tarea({ id: "t-eeeeee", title: "Cancelada", due: "2026-11-02", status: "cancelada" });

describe("tareas del día", () => {
  it("junta las del plan y las que vencen hoy; primero las pendientes; nunca las canceladas", () => {
    const lista = tareasDelDia([HECHA, OTRA, VENCE, CANCELADA, PLAN], "2026-11-02", new Set(["t-aaaaaa"]));
    expect(lista.map((t) => t.id)).toEqual(["t-bbbbbb", "t-aaaaaa", "t-cccccc"]);
  });
});

describe("actividades repetibles (ADR-0027)", () => {
  it("la casilla sale marcada si hoy ya hay sesión, aunque la actividad siga abierta", () => {
    const hoy = tarea({ status: "propuesta", frequency: "2-4", done_today: true });
    const el = casillaTarea(hoy, () => Promise.resolve(true));
    expect(el.querySelector("input")?.checked).toBe(true);
    expect(el.textContent).toContain("2-4 por semana");
  });
});

describe("casillas en la oficina del Coach", () => {
  const casillas = (root: HTMLElement) => [...root.querySelectorAll<HTMLInputElement>(".lo-hecha input[type=checkbox]")];

  it("marcar completa la tarea, desmarcar la reabre, y el cierre ya no la pregunta", async () => {
    const refrescar = vi.fn();
    const calls = installFakeApi({
      "GET /api/hoy": ok(briefing()),
      "GET /api/tareas": ok([PLAN, VENCE, HECHA]),
      "POST /api/tareas/t-aaaaaa/completar": ok({ ...PLAN, status: "completada", completed: "2026-11-02" }),
      "POST /api/tareas/t-cccccc/reabrir": ok({ ...HECHA, status: "programada", completed: null }),
    });
    const w = coachMontado(refrescar);
    await vi.waitFor(() => expect(casillas(w.el)).toHaveLength(3));
    expect(casillas(w.el).map((c) => c.checked)).toEqual([false, false, true]);
    expect(w.el.textContent).toContain("Tareas de hoy (1 de 3 hechas)");

    const informe = casillas(w.el).find((c) => c.closest(".lo-hecha")?.textContent?.includes("Informe de redes"));
    informe?.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toBe("«Informe de redes» completada."));
    expect(refrescar).toHaveBeenCalled();

    const hecha = casillas(w.el).find((c) => c.closest(".lo-hecha")?.textContent?.includes("Ya hecha"));
    hecha?.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toBe("«Ya hecha» vuelve a estar pendiente."));
    expect(calls.filter((c) => c.method === "POST").map((c) => c.url)).toEqual(["/api/tareas/t-aaaaaa/completar", "/api/tareas/t-cccccc/reabrir"]);
  });

  it("si el servidor rechaza el cambio, la casilla vuelve a como estaba y se ve el error", async () => {
    installFakeApi({
      "GET /api/hoy": ok(briefing()),
      "GET /api/tareas": ok([PLAN]),
      "POST /api/tareas/t-aaaaaa/completar": fail(409, "rechazado", "la tarea t-aaaaaa está cancelada"),
    });
    const w = coachMontado();
    await vi.waitFor(() => expect(casillas(w.el)).toHaveLength(1));
    casillas(w.el)[0]?.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toBe("la tarea t-aaaaaa está cancelada"));
    expect(casillas(w.el)[0]?.checked).toBe(false);
  });

  it("las tareas ya hechas no aparecen en el formulario del cierre", async () => {
    installFakeApi({ "GET /api/hoy": ok(briefing()), "GET /api/tareas": ok([{ ...PLAN, status: "completada", completed: "2026-11-02" }]) });
    const w = coachMontado();
    await vi.waitFor(() => expect(casillas(w.el)).toHaveLength(1));
    expect(w.el.querySelectorAll(".lo-task")).toHaveLength(0);
    expect(w.el.textContent).toContain("Ya hechas con la casilla: Informe de redes");
  });

  it("sin la lista de tareas, el resto del día se sigue viendo", async () => {
    installFakeApi({ "GET /api/hoy": ok(briefing()), "GET /api/tareas": fail(500, "interno", "fallo") });
    const w = coachMontado();
    await vi.waitFor(() => expect(w.el.textContent).toContain("No se pudieron leer las tareas: fallo"));
    expect(w.el.querySelector(".lo-task")).not.toBeNull();
  });
});
