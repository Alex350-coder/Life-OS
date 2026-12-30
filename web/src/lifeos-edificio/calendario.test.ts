// Ventana Calendario: mes con bloques y vencimientos, detalle de un día y limpiar una semana (ADR-0024).
// Datos inventados; la API es la falsa de src/test/fakeApi.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarClear, Task, Week } from "../api/types";
import { block, installFakeApi, ok, type Recorded } from "../test/fakeApi";
import { crearCalendario } from "./ventanas/calendario";
import type { Ventana } from "./ventana";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 15, 10, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const ESTADO = { configured: true, grants: [{ grant: "lectura", scope: "x", connected: true, obtained: null, problem: null }], can_read: true, problem: null };

function semana(week: string): Week {
  const conPlan = week === "2026-W46";
  return {
    week,
    zone: "America/Lima",
    path: conPlan ? "Semanal/2026-W46.md" : null,
    status: conPlan ? "aprobado" : null,
    origin: null,
    revision: 0,
    versions: 1,
    generated: null,
    justification: "",
    days: [],
    load: [],
    blocks: conPlan
      ? [
          block({ title: "Redes, tarde", day: "2026-11-10", span: "15:00–16:00", start: "2026-11-10T15:00:00-05:00", minutes: 60 }),
          block({ title: "Redes, mañana", day: "2026-11-10", span: "08:00–09:30", start: "2026-11-10T08:00:00-05:00" }),
          block({ kind: "protegido", title: "Gimnasio", task_id: null, day: "2026-11-10", span: "09:30–13:00", start: "2026-11-10T09:30:00-05:00", minutes: 210 }),
        ]
      : [],
  };
}

function tarea(over: Partial<Task>): Task {
  return { id: "t-aaaaaa", title: "Entregar informe", status: "programada", area: "universidad", effort: "2h", progress: null, priority: "alta", due: "2026-11-12", scheduled: null, completed: null, frequency: null, done_today: false, path: "01-Universidad/redes.md", archived: false, ...over };
}

const TAREAS = [tarea({}), tarea({ id: "t-cccccc", title: "Ya hecha", status: "completada" })];
const CLEAR: CalendarClear = { week: "2026-W46", zone: "America/Lima", events: [{ day: "2026-11-10", span: "08:00–09:30", title: "Life OS · Redes", start: "x", end: "y" }] };

type Rutas = Parameters<typeof installFakeApi>[0];

function api(extra: Rutas = {}): Recorded[] {
  return installFakeApi({
    "GET /api/calendario": ok(ESTADO),
    "GET /api/semana": (r) => ok(semana(new URL(r.url, "http://x").searchParams.get("semana") ?? "")),
    "GET /api/tareas": ok(TAREAS),
    ...extra,
  });
}

function boton(w: Ventana, texto: string): HTMLButtonElement {
  const b = [...w.el.querySelectorAll("button")].find((x) => x.textContent === texto);
  if (b === undefined) throw new Error(`no hay botón «${texto}»`);
  return b;
}

const dia = (w: Ventana, fecha: string) => w.el.querySelector<HTMLButtonElement>(`[data-fecha="${fecha}"]`);
const detalle = (w: Ventana) => w.el.querySelector(".lo-mes__detalle")?.textContent ?? "";

async function abierta(extra: Rutas = {}): Promise<{ w: Ventana; calls: Recorded[] }> {
  const calls = api(extra);
  const w = crearCalendario();
  w.open();
  await vi.waitFor(() => expect(dia(w, "2026-11-10")?.textContent).toContain("Redes"));
  return { w, calls };
}

describe("calendario: mes", () => {
  it("pinta el mes actual con los bloques de trabajo y lo que vence, sin las tareas hechas", async () => {
    const { w, calls } = await abierta();
    expect(w.el.textContent).toContain("Noviembre de 2026");
    expect(dia(w, "2026-11-12")?.textContent).toContain("Entregar informe");
    expect(dia(w, "2026-11-10")?.getAttribute("aria-label")).toBe("martes 10 de noviembre de 2026: 3 bloque(s)");
    expect(dia(w, "2026-11-10")?.textContent).toContain("Redes, mañana");
    expect(dia(w, "2026-11-10")?.textContent).not.toContain("Gimnasio"); // lo protegido no ocupa título
    expect(w.el.textContent).not.toContain("Ya hecha");
    expect(dia(w, "2026-11-15")?.classList.contains("lo-dia--hoy")).toBe(true);
    expect(dia(w, "2026-10-26")?.classList.contains("lo-dia--fuera")).toBe(true);
    const semanas = calls.filter((c) => c.url.startsWith("/api/semana")).map((c) => new URL(c.url, "http://x").searchParams.get("semana"));
    expect(semanas).toEqual(["2026-W44", "2026-W45", "2026-W46", "2026-W47", "2026-W48", "2026-W49"]);
  });

  it("clic en un día muestra sus bloques en orden de hora y sus vencimientos", async () => {
    const { w } = await abierta();
    dia(w, "2026-11-10")?.click();
    expect(detalle(w)).toContain("martes 10 de noviembre de 2026");
    expect(detalle(w)).toContain("plan aprobado");
    expect(detalle(w).indexOf("Redes, mañana")).toBeLessThan(detalle(w).indexOf("Gimnasio"));
    expect(detalle(w).indexOf("Gimnasio")).toBeLessThan(detalle(w).indexOf("Redes, tarde"));
    expect(detalle(w)).toContain("Nada vence este día.");
    expect(dia(w, "2026-11-10")?.getAttribute("aria-pressed")).toBe("true");

    dia(w, "2026-11-12")?.click();
    expect(detalle(w)).toContain("Entregar informe");
    expect(detalle(w)).toContain("Sin bloques del plan este día.");

    dia(w, "2026-11-20")?.click(); // la W47 no tiene plan
    expect(detalle(w)).toContain("sin plan");
  });

  it("el detalle puede pedir lo ocupado en Google solo para ese día", async () => {
    const busy = [
      { day: "2026-11-10", span: "18:00–19:00", start: "a", end: "b", source: "google:primary", confidence: "alta" },
      { day: "2026-11-11", span: "07:00–08:00", start: "a", end: "b", source: "google:primary", confidence: "alta" },
    ];
    const { w } = await abierta({ "GET /api/calendario/disponibilidad": ok({ week: "2026-W46", zone: "America/Lima", plan_path: null, plan_status: null, clashes: [], busy }) });
    await vi.waitFor(() => expect(w.el.textContent).toContain("Google Calendar conectado para lectura."));
    dia(w, "2026-11-10")?.click();
    boton(w, "Ver ocupado en Google").click();
    await vi.waitFor(() => expect(detalle(w)).toContain("18:00–19:00"));
    expect(detalle(w)).not.toContain("07:00–08:00");
  });

  it("la casilla muestra también las tareas hechas y canceladas", async () => {
    const { w } = await abierta();
    const casilla = w.el.querySelector<HTMLInputElement>(".lo-check__box");
    if (casilla === null) throw new Error("sin casilla");
    casilla.checked = true;
    casilla.dispatchEvent(new Event("change"));
    await vi.waitFor(() => expect(dia(w, "2026-11-12")?.textContent).toContain("Ya hecha"));
    expect(dia(w, "2026-11-12")?.getAttribute("aria-label")).toContain("2 vence(n)");
  });

  it("cambia de mes con los botones y con las flechas del teclado", async () => {
    const { w, calls } = await abierta();
    w.el.querySelector<HTMLButtonElement>('[aria-label="Mes siguiente"]')?.click();
    expect(w.el.textContent).toContain("Diciembre de 2026");
    await vi.waitFor(() => expect(calls.some((c) => c.url.includes("2026-W53"))).toBe(true));

    boton(w, "Hoy").click();
    expect(w.el.textContent).toContain("Noviembre de 2026");
    expect(dia(w, "2026-11-15")?.getAttribute("aria-pressed")).toBe("true");
    dia(w, "2026-11-15")?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(dia(w, "2026-11-22")?.getAttribute("aria-pressed")).toBe("true");
    dia(w, "2026-11-22")?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(dia(w, "2026-11-23")?.getAttribute("aria-pressed")).toBe("true");
    dia(w, "2026-11-23")?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(dia(w, "2026-11-30")?.getAttribute("aria-pressed")).toBe("true");
    dia(w, "2026-11-30")?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(w.el.textContent).toContain("Diciembre de 2026"); // salir del mes cambia la cuadrícula
    expect(dia(w, "2026-12-07")?.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("calendario: limpiar una semana", () => {
  it("solo deja borrar después de ver la lista de esa misma semana", async () => {
    const { w, calls } = await abierta({ "POST /api/calendario/limpieza/vista-previa": ok(CLEAR), "POST /api/calendario/limpieza": ok({ ...CLEAR, deleted: 1 }) });
    const borrar = boton(w, "Borrar de Google");
    expect(borrar.disabled).toBe(true);

    const campo = w.el.querySelector<HTMLInputElement>('input[placeholder^="AAAA-Wnn"]');
    if (campo === null) throw new Error("sin campo de semana");
    campo.value = "2026-W46";
    campo.dispatchEvent(new Event("input"));
    boton(w, "Ver qué se borraría").click();
    await vi.waitFor(() => expect(w.el.textContent).toContain("Life OS · Redes"));
    expect(borrar.disabled).toBe(false);

    campo.value = "2026-W47";
    campo.dispatchEvent(new Event("input"));
    expect(borrar.disabled).toBe(true); // otra semana: hay que volver a revisarla
    campo.value = "2026-W46";
    boton(w, "Ver qué se borraría").click();
    await vi.waitFor(() => expect(borrar.disabled).toBe(false));

    borrar.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toContain("Borrado(s) 1 evento(s) de Life OS de 2026-W46"));
    expect(borrar.disabled).toBe(true);
    const enviado = calls.find((c) => c.method === "POST" && c.url === "/api/calendario/limpieza");
    expect(enviado?.body).toEqual({ semana: "2026-W46" });
    expect(enviado?.headers["X-CSRF-Token"]).toBe("csrf-de-prueba");
  });

  it("sin eventos no habilita el borrado y lo dice", async () => {
    const { w } = await abierta({ "POST /api/calendario/limpieza/vista-previa": ok({ ...CLEAR, events: [] }) });
    boton(w, "Ver qué se borraría").click();
    await vi.waitFor(() => expect(w.el.textContent).toContain("No hay eventos de Life OS publicados para 2026-W46."));
    expect(boton(w, "Borrar de Google").disabled).toBe(true);
  });

  it("el estado sigue explicando lo que solo se hace en la CLI", async () => {
    const { w } = await abierta();
    await vi.waitFor(() => expect(w.el.textContent).toContain("Google Calendar conectado para lectura."));
    expect(w.el.textContent).toContain("se hacen en la CLI");
  });
});
