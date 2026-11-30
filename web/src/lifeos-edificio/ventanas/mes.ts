// Cálculos del calendario mensual (solo presentación, sin DOM ni red). Las fechas son «AAAA-MM-DD» y se
// calculan en UTC para no depender de la zona del navegador; solo `hoyLocal` mira el reloj local.
import type { PlanBlock, Task } from "../../api/types";

export interface Celda {
  fecha: string;
  dia: number;
  delMes: boolean;
}

export interface DiaCalendario {
  bloques: readonly PlanBlock[];
  tareas: readonly Task[];
}

const DIA_MS = 86_400_000;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function utc(fecha: string): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1));
}

/** Lunes = 0 … domingo = 6. */
function diaSemana(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

/** Filas de 7 días (lunes a domingo) que cubren el mes `mes` (1–12) completo. */
export function cuadriculaMes(anio: number, mes: number): Celda[][] {
  const primero = new Date(Date.UTC(anio, mes - 1, 1));
  const ultimo = new Date(Date.UTC(anio, mes, 0));
  const inicio = primero.getTime() - diaSemana(primero) * DIA_MS;
  const fin = ultimo.getTime() + (6 - diaSemana(ultimo)) * DIA_MS;
  const filas: Celda[][] = [];
  for (let t = inicio; t <= fin; t += 7 * DIA_MS) {
    filas.push(
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(t + i * DIA_MS);
        return { fecha: iso(d), dia: d.getUTCDate(), delMes: d.getUTCMonth() === mes - 1 };
      }),
    );
  }
  return filas;
}

/** Semana ISO 8601 de una fecha: «2026-W45». */
export function semanaIso(fecha: string): string {
  const d = utc(fecha);
  const jueves = new Date(d.getTime() + (3 - diaSemana(d)) * DIA_MS); // el jueves decide el año
  const anio = jueves.getUTCFullYear();
  const semana = Math.floor((jueves.getTime() - Date.UTC(anio, 0, 1)) / (7 * DIA_MS)) + 1;
  return `${anio}-W${String(semana).padStart(2, "0")}`;
}

/** Semanas ISO de las filas de la cuadrícula, en orden. */
export function semanasDelMes(anio: number, mes: number): string[] {
  return cuadriculaMes(anio, mes).map((fila) => semanaIso(fila[0]?.fecha ?? ""));
}

/** Por día: los bloques en orden de hora y las tareas que vencen ese día. */
export function agruparPorDia(bloques: readonly PlanBlock[], tareas: readonly Task[]): Map<string, DiaCalendario> {
  const dias = new Map<string, { bloques: PlanBlock[]; tareas: Task[] }>();
  const de = (fecha: string) => {
    const actual = dias.get(fecha) ?? { bloques: [], tareas: [] };
    dias.set(fecha, actual);
    return actual;
  };
  const ordenados = [...bloques].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  for (const b of ordenados) de(b.day).bloques.push(b);
  for (const t of tareas) if (t.due !== null) de(t.due).tareas.push(t);
  return dias;
}

export function moverMes(anio: number, mes: number, delta: number): { anio: number; mes: number } {
  const total = anio * 12 + (mes - 1) + delta;
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 };
}

/** «Noviembre de 2026» (solo la primera letra en mayúscula). */
export function nombreMes(anio: number, mes: number): string {
  const nombre = MESES[mes - 1] ?? "";
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} de ${anio}`;
}

/** «2026-11-02» → «lunes 2 de noviembre de 2026». */
export function fechaLarga(fecha: string): string {
  const d = utc(fecha);
  return `${DIAS[d.getUTCDay()] ?? ""} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()] ?? ""} de ${d.getUTCFullYear()}`;
}

/** La fecha de hoy según el reloj local del navegador (el del propietario). */
export function hoyLocal(ahora: Date = new Date()): string {
  const m = String(ahora.getMonth() + 1).padStart(2, "0");
  const d = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${m}-${d}`;
}
