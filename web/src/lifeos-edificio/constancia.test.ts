// Ventana Constancia (ADR-0025): gráfico tipo GitHub de las tareas completadas y del gimnasio, y el botón
// para marcar el gimnasio de hoy. Datos inventados; API falsa.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Constancy, ConstancyDay } from "../api/types";
import { fail, installFakeApi, ok } from "../test/fakeApi";
import { crearConstancia } from "./ventanas/constancia";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function constancia(dias: [number, boolean | null][]): Constancy {
  const inicio = Date.parse("2026-11-02T00:00:00Z"); // lunes
  const days: ConstancyDay[] = dias.map(([tasks, gym], i) => ({ day: new Date(inicio + i * 86_400_000).toISOString().slice(0, 10), tasks, gym }));
  return { start: days[0]?.day ?? "", end: days.at(-1)?.day ?? "", days };
}

const DATOS = constancia([[2, true], [0, false], [5, true], [1, null]]);

function abrir(rutas: Parameters<typeof installFakeApi>[0]) {
  const calls = installFakeApi(rutas);
  const w = crearConstancia(() => undefined);
  document.body.append(w.el);
  w.open();
  return { w, calls };
}

const celdas = (w: HTMLElement, cual: string) => [...w.querySelectorAll<HTMLElement>(`[data-grafico="${cual}"] .lo-celda[data-dia]`)];

describe("ventana Constancia", () => {
  it("pinta un cuadro por día con su nivel y su texto, y resume las rachas", async () => {
    const { w } = abrir({ "GET /api/constancia": ok(DATOS) });
    await vi.waitFor(() => expect(celdas(w.el, "tareas")).toHaveLength(4));
    expect(celdas(w.el, "tareas").map((c) => c.className)).toEqual(["lo-celda lo-celda--2", "lo-celda lo-celda--0", "lo-celda lo-celda--4", "lo-celda lo-celda--1"]);
    expect(celdas(w.el, "tareas")[2]?.title).toBe("miércoles 4 de noviembre de 2026: 5 tareas completadas");
    expect(celdas(w.el, "gimnasio").map((c) => c.className)).toEqual(["lo-celda lo-celda--si", "lo-celda lo-celda--no", "lo-celda lo-celda--si", "lo-celda"]);
    expect(celdas(w.el, "gimnasio")[3]?.title).toBe("jueves 5 de noviembre de 2026: sin marcar");
    expect(w.el.textContent).toContain("3 días con tareas · racha 2 · mejor 2");
    expect(w.el.textContent).toContain("2 días de gimnasio · racha 1 · mejor 1");
    expect(w.el.textContent).toContain("Hoy: sin marcar");
  });

  it("dice «1 día» en singular", async () => {
    const { w } = abrir({ "GET /api/constancia": ok(constancia([[0, null], [1, true]])) });
    await vi.waitFor(() => expect(w.el.textContent).toContain("1 día con tareas"));
    expect(w.el.textContent).toContain("1 día de gimnasio");
  });

  it("marcar el gimnasio de hoy lo guarda y recarga el gráfico", async () => {
    let fue = false;
    const { w, calls } = abrir({
      "GET /api/constancia": () => ok(constancia([[2, true], [0, false], [5, true], [1, fue ? true : null]])),
      "POST /api/gimnasio": () => {
        fue = true;
        return ok({ day: "2026-11-05", gym: true });
      },
    });
    await vi.waitFor(() => expect(celdas(w.el, "gimnasio")).toHaveLength(4));
    [...w.el.querySelectorAll("button")].find((b) => b.textContent === "Sí, fui")?.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toBe("Gimnasio de hoy: sí."));
    await vi.waitFor(() => expect(celdas(w.el, "gimnasio")[3]?.className).toBe("lo-celda lo-celda--si"));
    expect(w.el.textContent).toContain("Hoy: fuiste");
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ fue: true });
  });

  it("«No fui» también se guarda, y un error se ve en la ventana", async () => {
    const { w, calls } = abrir({ "GET /api/constancia": ok(DATOS), "POST /api/gimnasio": fail(409, "rechazado", "no se pudo escribir") });
    await vi.waitFor(() => expect(celdas(w.el, "gimnasio")).toHaveLength(4));
    [...w.el.querySelectorAll("button")].find((b) => b.textContent === "No fui")?.click();
    await vi.waitFor(() => expect(w.el.querySelector(".lo-status")?.textContent).toBe("no se pudo escribir"));
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ fue: false });
  });
});
