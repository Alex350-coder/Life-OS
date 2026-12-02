// Limpiar el panel de actividad del edificio: SOLO la vista. La actividad sale del log de auditoría
// (GET /api/historial), que no se toca nunca desde aquí (ADR-0008: 90 días, purga explícita). Se recuerda en
// este navegador el momento de la limpieza y desde entonces solo se muestra lo posterior; la ventana Historial
// sigue enseñándolo todo.
import type { FeedItem } from "../habblaud/shared/types";

export const CLAVE_LIMPIEZA = "lifeos:actividad:limpiada";

export type Almacen = Pick<Storage, "getItem" | "setItem">;

/** El momento guardado, o null si no hay, si no es válido o si el navegador no deja leer. */
export function leerLimpieza(almacen: Almacen | null): number | null {
  try {
    const valor = Number(almacen?.getItem(CLAVE_LIMPIEZA) ?? "");
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  } catch {
    return null; // almacenamiento bloqueado: se muestra todo, como si no se hubiera limpiado
  }
}

export function guardarLimpieza(almacen: Almacen | null, momento: number): void {
  try {
    almacen?.setItem(CLAVE_LIMPIEZA, String(momento));
  } catch {
    // Sin almacenamiento la limpieza dura hasta recargar la página; no es un error para el propietario.
  }
}

/**
 * Hasta dónde se limpia: el evento más reciente que se ve ahora. Así un reloj del navegador adelantado o
 * atrasado respecto al servidor no oculta actividad nueva ni deja ver la ya limpiada.
 */
export function momentoDeLimpieza(items: readonly FeedItem[], ahora: number): number {
  return items.reduce((max, i) => Math.max(max, i.activity.at), items.length === 0 ? ahora : 0);
}

export function posteriores<T extends FeedItem>(items: T[], desde: number | null): T[] {
  return desde === null ? items : items.filter((i) => i.activity.at > desde);
}
