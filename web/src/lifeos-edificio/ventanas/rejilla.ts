// Cálculos del gráfico de constancia tipo GitHub (solo presentación, sin DOM ni red): una columna por semana
// (lunes a domingo), un nivel de color por cantidad, el mes encima de su primera columna y las rachas.
import type { ConstancyDay } from "../../api/types";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
// Tareas a partir de las que se sube de nivel: 1, 2, 3-4 y 5 o más.
const UMBRALES = [1, 2, 3, 5] as const;
const MIN_COLUMNAS_MES = 3; // un mes con menos columnas antes del siguiente no lleva nombre (se pisarían)

export type Columna = (ConstancyDay | null)[];

/** Lunes = 0 … domingo = 6, sin depender de la zona del navegador. */
function diaSemana(fecha: string): number {
  return (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** Columnas de 7 casillas; null donde la semana empieza antes o acaba después del periodo. */
export function columnas(dias: readonly ConstancyDay[]): Columna[] {
  const primero = dias[0];
  if (primero === undefined) return [];
  const celdas: (ConstancyDay | null)[] = [...Array<null>(diaSemana(primero.day)).fill(null), ...dias];
  while (celdas.length % 7 !== 0) celdas.push(null);
  const out: Columna[] = [];
  for (let i = 0; i < celdas.length; i += 7) out.push(celdas.slice(i, i + 7));
  return out;
}

/** 0 (nada) a 4 (mucho). */
export function nivel(tareas: number): number {
  return UMBRALES.filter((u) => tareas >= u).length;
}

export function etiquetasMes(cols: readonly Columna[]): { columna: number; texto: string }[] {
  const out: { columna: number; texto: string }[] = [];
  let anterior = "";
  cols.forEach((col, i) => {
    const dia = col.find((d) => d !== null);
    if (dia === undefined || dia === null) return;
    const mes = dia.day.slice(0, 7);
    if (mes !== anterior) out.push({ columna: i, texto: MESES[Number(mes.slice(5)) - 1] ?? "" });
    anterior = mes;
  });
  return out.filter((e, i) => {
    const siguiente = out[i + 1];
    return siguiente === undefined || siguiente.columna - e.columna >= MIN_COLUMNAS_MES;
  });
}

/**
 * Racha actual (días seguidos que cumplen, terminando hoy o, si hoy aún no, ayer), mejor racha y total
 * de días que cumplen en el periodo.
 */
export function rachas(dias: readonly ConstancyDay[], cumple: (d: ConstancyDay) => boolean): { actual: number; mejor: number; total: number } {
  let mejor = 0;
  let corriendo = 0;
  let total = 0;
  for (const d of dias) {
    corriendo = cumple(d) ? corriendo + 1 : 0;
    mejor = Math.max(mejor, corriendo);
    if (cumple(d)) total += 1;
  }
  const hasta = dias.length > 0 && cumple(dias[dias.length - 1] as ConstancyDay) ? dias.length : dias.length - 1;
  let actual = 0;
  for (let i = hasta - 1; i >= 0 && cumple(dias[i] as ConstancyDay); i--) actual += 1;
  return { actual, mejor, total };
}
