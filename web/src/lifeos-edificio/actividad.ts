// Limpiar el panel de actividad del edificio: SOLO la vista. La actividad sale del log de auditoría
// (GET /api/historial), que no se toca nunca desde aquí (ADR-0008: 90 días, purga explícita). Se recuerda en
// este navegador hasta dónde se limpió y desde entonces solo se muestra lo posterior; la ventana Historial
// sigue enseñándolo todo.
import type { FeedItem } from "../habblaud/shared/types";

export const CLAVE_LIMPIEZA = "lifeos:actividad:limpiada";
const MAX_IDS = 200; // como mucho, lo que trae el historial del edificio

export type Almacen = Pick<Storage, "getItem" | "setItem">;

/**
 * Hasta dónde se limpió: la hora del evento más reciente y los eventos que tenían esa misma hora. Un evento
 * nuevo con la misma hora (dos en el mismo milisegundo, o un reloj fijo) sigue apareciendo.
 */
export interface Limpieza {
  hasta: number;
  ids: string[];
}

function esLimpieza(v: unknown): v is Limpieza {
  if (typeof v !== "object" || v === null) return false;
  const { hasta, ids } = v as Record<string, unknown>;
  return typeof hasta === "number" && Number.isFinite(hasta) && hasta > 0 && Array.isArray(ids) && ids.length <= MAX_IDS && ids.every((i) => typeof i === "string");
}

/** Lo guardado, o null si no hay, si no es válido o si el navegador no deja leer. */
export function leerLimpieza(almacen: Almacen | null): Limpieza | null {
  try {
    const crudo = almacen?.getItem(CLAVE_LIMPIEZA);
    if (crudo === null || crudo === undefined) return null;
    const valor: unknown = JSON.parse(crudo);
    return esLimpieza(valor) ? { hasta: valor.hasta, ids: [...valor.ids] } : null;
  } catch {
    return null; // valor dañado o almacenamiento bloqueado: se muestra todo, como si no se hubiera limpiado
  }
}

export function guardarLimpieza(almacen: Almacen | null, limpieza: Limpieza): void {
  try {
    almacen?.setItem(CLAVE_LIMPIEZA, JSON.stringify(limpieza));
  } catch {
    // Sin almacenamiento la limpieza dura hasta recargar la página; no es un error para el propietario.
  }
}

/**
 * La limpieza de lo que se ve ahora. Usa la hora del evento más reciente, no el reloj del navegador, para que
 * un reloj adelantado o atrasado respecto al servidor no oculte actividad nueva.
 */
export function limpiezaDe(items: readonly FeedItem[], ahora: number): Limpieza {
  if (items.length === 0) return { hasta: ahora, ids: [] };
  const hasta = Math.max(...items.map((i) => i.activity.at));
  return { hasta, ids: items.filter((i) => i.activity.at === hasta).map((i) => i.id).slice(-MAX_IDS) };
}

export function posteriores<T extends FeedItem>(items: T[], limpieza: Limpieza | null): T[] {
  if (limpieza === null) return items;
  const vistos = new Set(limpieza.ids);
  return items.filter((i) => i.activity.at > limpieza.hasta || (i.activity.at === limpieza.hasta && !vistos.has(i.id)));
}
