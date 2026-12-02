// Limpiar la actividad del edificio: solo la vista. El log de auditoría no se toca (ADR-0008). Datos inventados.
import { describe, expect, it } from "vitest";
import type { FeedItem } from "../habblaud/shared/types";
import { CLAVE_LIMPIEZA, guardarLimpieza, leerLimpieza, momentoDeLimpieza, posteriores } from "./actividad";

function item(id: string, at: number): FeedItem {
  return { id, agentId: "jefe", agentName: "Jefe", roomId: "oficina:jefe", roomName: "Oficina del Jefe", activity: { id, kind: "other", icon: "•", text: id, at } };
}

function memoria(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), datos };
}

describe("limpieza de la actividad", () => {
  it("solo deja lo posterior al momento de la limpieza", () => {
    const items = [item("a", 100), item("b", 200), item("c", 300)];
    expect(posteriores(items, 200).map((i) => i.id)).toEqual(["c"]);
    expect(posteriores(items, null)).toBe(items);
  });

  it("el momento es el del evento más reciente, para no depender del reloj del navegador", () => {
    expect(momentoDeLimpieza([item("a", 100), item("b", 300), item("c", 200)], 50)).toBe(300);
    expect(momentoDeLimpieza([], 1234)).toBe(1234);
  });

  it("se guarda y se lee del almacenamiento del navegador", () => {
    const s = memoria();
    guardarLimpieza(s, 300);
    expect(s.datos.get(CLAVE_LIMPIEZA)).toBe("300");
    expect(leerLimpieza(s)).toBe(300);
  });

  it.each([["basura"], ["-5"], ["1e400"], [""]])("un valor guardado no válido (%s) se ignora", (valor) => {
    expect(leerLimpieza(memoria({ [CLAVE_LIMPIEZA]: valor }))).toBeNull();
  });

  it("sin almacenamiento, o si falla, no rompe nada", () => {
    expect(leerLimpieza(null)).toBeNull();
    const roto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("lleno"); } };
    expect(leerLimpieza(roto)).toBeNull();
    expect(() => guardarLimpieza(roto, 1)).not.toThrow();
  });
});
