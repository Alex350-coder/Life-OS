// Cálculos del calendario mensual (puros, sin DOM ni red). Datos inventados.
import { describe, expect, it } from "vitest";
import type { Task } from "../../api/types";
import { block } from "../../test/fakeApi";
import { agruparPorDia, cuadriculaMes, fechaLarga, hoyLocal, moverMes, nombreMes, semanaIso, semanasDelMes } from "./mes";

function tarea(over: Partial<Task> = {}): Task {
  return { id: "t-aaaaaa", title: "Entregar informe", status: "programada", area: "universidad", effort: "2h", progress: null, priority: "alta", due: "2026-11-04", scheduled: null, completed: null, frequency: null, done_today: false, path: "01-Universidad/redes.md", archived: false, ...over };
}

describe("cuadrícula del mes", () => {
  it("empieza en lunes y completa semanas enteras con días de los meses vecinos", () => {
    const filas = cuadriculaMes(2026, 11); // 1 de noviembre de 2026 es domingo
    expect(filas.every((f) => f.length === 7)).toBe(true);
    expect(filas[0]?.[0]).toEqual({ fecha: "2026-10-26", dia: 26, delMes: false });
    expect(filas[0]?.[6]).toEqual({ fecha: "2026-11-01", dia: 1, delMes: true });
    expect(filas.at(-1)?.at(-1)?.fecha).toBe("2026-12-06");
    expect(filas.flat().filter((c) => c.delMes)).toHaveLength(30);
  });

  it("un febrero que empieza en lunes y no bisiesto ocupa 4 filas", () => {
    expect(cuadriculaMes(2027, 2)).toHaveLength(4);
  });
});

describe("semanas ISO", () => {
  it.each([
    ["2026-11-02", "2026-W45"],
    ["2026-11-08", "2026-W45"],
    ["2027-01-01", "2026-W53"],
    ["2024-12-30", "2025-W01"],
  ])("%s pertenece a %s", (fecha, semana) => {
    expect(semanaIso(fecha)).toBe(semana);
  });

  it("las semanas del mes son las filas de su cuadrícula, sin repetir", () => {
    expect(semanasDelMes(2026, 11)).toEqual(["2026-W44", "2026-W45", "2026-W46", "2026-W47", "2026-W48", "2026-W49"]);
  });
});

describe("agrupar por día", () => {
  it("ordena los bloques por hora y pone cada tarea en su día de vencimiento", () => {
    const tarde = block({ title: "Tarde", start: "2026-11-02T20:00:00+00:00", span: "15:00–16:00" });
    const manana = block({ title: "Mañana", start: "2026-11-02T13:00:00+00:00", span: "08:00–09:00" });
    const otro = block({ title: "Otro día", day: "2026-11-03" });
    const dias = agruparPorDia([tarde, otro, manana], [tarea(), tarea({ id: "t-bbbbbb", due: null })]);
    expect(dias.get("2026-11-02")?.bloques.map((b) => b.title)).toEqual(["Mañana", "Tarde"]);
    expect(dias.get("2026-11-03")?.bloques).toHaveLength(1);
    expect(dias.get("2026-11-04")?.tareas.map((t) => t.id)).toEqual(["t-aaaaaa"]);
    expect([...dias.keys()].sort()).toEqual(["2026-11-02", "2026-11-03", "2026-11-04"]);
  });
});

describe("navegación y textos", () => {
  it("mover el mes cruza los años", () => {
    expect(moverMes(2026, 12, 1)).toEqual({ anio: 2027, mes: 1 });
    expect(moverMes(2026, 1, -1)).toEqual({ anio: 2025, mes: 12 });
    expect(moverMes(2026, 11, 0)).toEqual({ anio: 2026, mes: 11 });
  });

  it("nombres en español sin depender de la zona del navegador", () => {
    expect(nombreMes(2026, 11)).toBe("Noviembre de 2026");
    expect(fechaLarga("2026-11-02")).toBe("lunes 2 de noviembre de 2026");
  });

  it("hoy se toma en la hora local", () => {
    expect(hoyLocal(new Date(2026, 10, 29, 23, 30))).toBe("2026-11-29");
  });
});
