// Origen: Habblaud (MIT), commit faa1a, client/src/art/surfaces/floor.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Pisos gerados em blocos ("chunks") de 8x8 tiles a partir de coordenadas de MUNDO (puro).
// Assim tábuas de madeira, veios de mármore e manchas do cimento continuam de um tile para o
// outro sem emendas, e o cache fica limitado ao tamanho do mundo (não ao formato das áreas).
import { TILE } from '../api';

export const CHUNK_TILES = 8;
export const CHUNK_PX = CHUNK_TILES * TILE;

/** Hash inteiro determinístico de até 3 coordenadas + semente. */
export function h3(a: number, b: number, c = 0, seed = 0): number {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ Math.imul(c | 0, 0xc2b2ae3d) ^ Math.imul(seed | 0, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return h >>> 0;
}

export interface FloorOpts {
  seed: number;
  tint?: string;
  tint2?: string;
}

// ------------------------------------------------------------------ pisos por tile

// ------------------------------------------------------------------ pisos contínuos
