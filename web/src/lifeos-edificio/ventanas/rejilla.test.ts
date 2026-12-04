// Cálculos del gráfico de constancia tipo GitHub (puros). Datos inventados.
import { describe, expect, it } from "vitest";
import type { ConstancyDay } from "../../api/types";
import { columnas, etiquetasMes, nivel, rachas } from "./rejilla";

function dias(desde: string, valores: [number, boolean | null][]): ConstancyDay[] {
  const inicio = Date.parse(`${desde}T00:00:00Z`);
  return valores.map(([tasks, gym], i) => ({ day: new Date(inicio + i * 86_400_000).toISOString().slice(0, 10), tasks, gym }));
}

describe("rejilla de constancia", () => {
  it("una columna por semana, de lunes a domingo, con huecos antes y después", () => {
    // 2026-11-04 es miércoles; 2026-11-10 es martes.
    const cols = columnas(dias("2026-11-04", Array.from({ length: 7 }, () => [1, null])));
    expect(cols).toHaveLength(2);
    expect(cols[0]?.map((d) => d?.day ?? null)).toEqual([null, null, "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"]);
    expect(cols[1]?.map((d) => d?.day ?? null)).toEqual(["2026-11-09", "2026-11-10", null, null, null, null, null]);
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 3],
    [5, 4],
    [12, 4],
  ])("%i tareas → nivel %i", (tareas, esperado) => {
    expect(nivel(tareas)).toBe(esperado);
  });

  it("pone el nombre del mes en la primera columna de cada mes", () => {
    const cols = columnas(dias("2026-10-05", Array.from({ length: 63 }, () => [0, null])));
    expect(etiquetasMes(cols)).toEqual([
      { columna: 0, texto: "oct" },
      { columna: 4, texto: "nov" },
    ]);
  });

  it("omite el mes que no cabe antes del siguiente, como GitHub", () => {
    // 2026-10-31 es sábado: la primera columna (26 de octubre al 1 de noviembre) es casi toda de octubre.
    const cols = columnas(dias("2026-10-31", Array.from({ length: 30 }, () => [0, null])));
    expect(etiquetasMes(cols).map((e) => e.texto)).toEqual(["nov"]);
  });

  it("racha actual (hoy cuenta si ya se cumplió; si no, desde ayer) y mejor racha", () => {
    const d = dias("2026-11-01", [[1, true], [2, true], [0, false], [1, true], [3, true], [1, true], [0, null]]);
    expect(rachas(d, (x) => x.tasks > 0)).toEqual({ actual: 3, mejor: 3, total: 5 });
    expect(rachas(d, (x) => x.gym === true)).toEqual({ actual: 3, mejor: 3, total: 5 });
    const hoyHecho = dias("2026-11-01", [[0, null], [1, null], [1, null]]);
    expect(rachas(hoyHecho, (x) => x.tasks > 0)).toEqual({ actual: 2, mejor: 2, total: 2 });
    expect(rachas([], (x) => x.tasks > 0)).toEqual({ actual: 0, mejor: 0, total: 0 });
  });
});
