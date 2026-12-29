// Origen: Habblaud (MIT), commit faa1a, client/src/art/furniture/index.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Despacho dos móveis por kind (puro). Cada combinação (kind, variant, state, variação) é gerada uma
// vez e guardada em cache por quem chama (ver art/index.ts).
import { FURNITURE, type FurnitureKind } from '../api';

/** Quantas variações de detalhes (seed) cada kind tem; os demais ignoram a seed. */
export const SEED_VARIATIONS: Partial<Record<FurnitureKind, number>> = {
  desk: 6,
  desk_back: 4,
  bookshelf: 4,
  binder_shelf: 4,
  meeting_table: 2,
  shelf_wall: 3,
  painting: 2,
  coffee_table: 2,
  plant_small: 3,
  plant_tall: 3,
};

/** Normaliza variante/estado para valores válidos do catálogo. */
export function normalizeFurniture(kind: FurnitureKind, variant?: string, state?: number, seed?: number): { variant: string | undefined; state: number; vseed: number } {
  const def = FURNITURE[kind];
  const v = def.variants ? (variant && def.variants.includes(variant) ? variant : def.variants[0]) : undefined;
  const states = def.states ?? 1;
  const st = Math.max(0, Math.min(states - 1, Math.floor(state ?? 0)));
  const n = SEED_VARIATIONS[kind] ?? 1;
  const vseed = n > 1 ? (((Math.floor(seed ?? 0) % n) + n) % n) : 0;
  return { variant: v, state: st, vseed };
}
