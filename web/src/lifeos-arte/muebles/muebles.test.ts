// @vitest-environment node
import { FURNITURE, type FurnitureKind } from "../../habblaud/art/api";
import type { BufSprite } from "../../habblaud/art/core/sprite";
import contrato from "./contrato.json";
import { dibujarMueble } from "./index";

const TIPOS = Object.keys(FURNITURE) as FurnitureKind[];

/** Medidas y zonas del arte original de Habblaud (commit faa1a), tomadas antes de retirarlo: el mundo cuenta con ellas. */
interface Medidas { ancho: number; arriba: number; abajo: number; frente: boolean; zonas: string[] }
const CONTRATO: Readonly<Record<string, Medidas>> = contrato;

interface Caso { kind: FurnitureKind; variante: string | undefined; estado: number; semilla: number }

const CASOS: Caso[] = TIPOS.flatMap((kind) => {
  const meta = FURNITURE[kind] as { variants?: readonly string[]; states?: number };
  const variantes = [undefined, ...(meta.variants ?? [])];
  return variantes.flatMap((variante) =>
    Array.from({ length: meta.states ?? 1 }, (_, estado) => estado).flatMap((estado) =>
      [0, 1, 2, 3, 4, 5].map((semilla) => ({ kind, variante, estado, semilla })),
    ),
  );
});

const nombre = (c: Caso) => `${c.kind}/${c.variante ?? "-"}/${c.estado}/${c.semilla}`;
function medidas(c: Caso): Medidas {
  const m = CONTRATO[c.variante === undefined ? c.kind : `${c.kind}/${c.variante}`];
  if (m === undefined) throw new Error(`sin contrato: ${nombre(c)}`);
  return m;
}
const relativos = (s: BufSprite) => Object.fromEntries(Object.entries(s.rects ?? {}).map(([k, r]) => [k, [r.w, r.h]]));

describe("muebles de la estación", () => {
  it("dibuja los 46 tipos con todas sus variantes y estados", () => {
    expect(TIPOS).toHaveLength(46);
    for (const c of CASOS) {
      const f = dibujarMueble(c.kind, c.variante, c.estado, c.semilla);
      expect(f.base.buf.countOpaque(), nombre(c)).toBeGreaterThan(20);
    }
  });

  it("conserva las zonas dinámicas y la capa delantera del contrato", () => {
    for (const c of CASOS) {
      const nuevo = dibujarMueble(c.kind, c.variante, c.estado, c.semilla);
      const { zonas, frente } = medidas(c);
      expect(Object.keys(nuevo.base.rects ?? {}).sort().join(","), nombre(c)).toBe(zonas[c.semilla] ?? zonas[0]);
      expect(nuevo.front !== undefined, nombre(c)).toBe(frente);
    }
  });

  it("las zonas dinámicas caben en el dibujo", () => {
    for (const c of CASOS) {
      const { buf, rects } = dibujarMueble(c.kind, c.variante, c.estado, c.semilla).base;
      for (const r of Object.values(rects ?? {})) {
        expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= buf.w && r.y + r.h <= buf.h, nombre(c)).toBe(true);
      }
    }
  });

  it("la pantalla principal mide 14 × 9 en todas las consolas", () => {
    for (let s = 0; s < 6; s++) expect(relativos(dibujarMueble("desk", "white", 0, s).base)["screen"]).toEqual([14, 9]);
  });

  it("no invade más espacio que el mueble original", () => {
    // Margen de 5 px: el mundo ordena y tapa según estas medidas.
    for (const c of CASOS) {
      const n = dibujarMueble(c.kind, c.variante, c.estado, c.semilla).base;
      const m = medidas(c);
      expect(n.buf.h - n.ay, `${nombre(c)} por debajo`).toBeLessThanOrEqual(m.abajo + 5);
      expect(n.ay, `${nombre(c)} por arriba`).toBeLessThanOrEqual(m.arriba + 5);
      expect(n.buf.w, `${nombre(c)} de ancho`).toBeLessThanOrEqual(m.ancho + 8);
    }
  });

  it("los estados se distinguen", () => {
    const px = (kind: FurnitureKind, estado: number) => {
      const f = dibujarMueble(kind, undefined, estado, 0);
      return [f.base, f.front].map((s) => s?.buf.data.join(",")).join("|");
    };
    for (const kind of ["elevator", "coffee_machine", "toilet_stall"] as const) expect(px(kind, 0), kind).not.toBe(px(kind, 1));
  });
});
