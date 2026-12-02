// Limpiar la actividad del edificio: solo la vista. El log de auditoría no se toca (ADR-0008). Datos inventados.
import { describe, expect, it } from "vitest";
import type { FeedItem } from "../habblaud/shared/types";
import { CLAVE_LIMPIEZA, guardarLimpieza, leerLimpieza, limpiezaDe, posteriores } from "./actividad";

function item(id: string, at: number): FeedItem {
  return { id, agentId: "jefe", agentName: "Jefe", roomId: "oficina:jefe", roomName: "Oficina del Jefe", activity: { id, kind: "other", icon: "•", text: id, at } };
}

function memoria(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), datos };
}

describe("limpieza de la actividad", () => {
  it("solo deja lo posterior a la limpieza", () => {
    const items = [item("a", 100), item("b", 200), item("c", 300)];
    expect(posteriores(items, { hasta: 200, ids: ["b"] }).map((i) => i.id)).toEqual(["c"]);
    expect(posteriores(items, null)).toBe(items);
  });

  it("un evento nuevo con la misma hora que el último limpiado sí aparece", () => {
    const limpieza = limpiezaDe([item("a", 100), item("b", 300), item("c", 300)], 50);
    expect(limpieza).toEqual({ hasta: 300, ids: ["b", "c"] });
    const despues = [item("a", 100), item("b", 300), item("c", 300), item("d", 300)];
    expect(posteriores(despues, limpieza).map((i) => i.id)).toEqual(["d"]);
  });

  it("se toma el evento más reciente, no el reloj del navegador; sin eventos, el reloj", () => {
    expect(limpiezaDe([item("a", 100)], 9_999).hasta).toBe(100);
    expect(limpiezaDe([], 1234)).toEqual({ hasta: 1234, ids: [] });
  });

  it("se guarda y se lee del almacenamiento del navegador", () => {
    const s = memoria();
    guardarLimpieza(s, { hasta: 300, ids: ["b"] });
    expect(JSON.parse(s.datos.get(CLAVE_LIMPIEZA) ?? "")).toEqual({ hasta: 300, ids: ["b"] });
    expect(leerLimpieza(s)).toEqual({ hasta: 300, ids: ["b"] });
  });

  it.each([["basura"], ["300"], ['{"hasta":-5,"ids":[]}'], ['{"hasta":1,"ids":[3]}'], ['{"hasta":"1","ids":[]}'], [""]])(
    "un valor guardado no válido (%s) se ignora",
    (valor) => {
      expect(leerLimpieza(memoria({ [CLAVE_LIMPIEZA]: valor }))).toBeNull();
    },
  );

  it("sin almacenamiento, o si falla, no rompe nada", () => {
    expect(leerLimpieza(null)).toBeNull();
    const roto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("lleno"); } };
    expect(leerLimpieza(roto)).toBeNull();
    expect(() => guardarLimpieza(roto, { hasta: 1, ids: [] })).not.toThrow();
  });
});
