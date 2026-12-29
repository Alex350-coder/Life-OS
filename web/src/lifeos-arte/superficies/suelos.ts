// Suelos de la estación en bloques de 8 × 8 tiles calculados con coordenadas de mundo (puro): sin costuras.
import type { FloorKind } from "../../habblaud/art/api";
import { mix, parseColor, shade, type RGBA } from "../../habblaud/art/core/color";
import { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { CHUNK_PX, h3, type FloorOpts } from "../../habblaud/art/surfaces/floor";

type Pintor = (x: number, y: number) => RGBA;

const tono = (c: string, k = 0): RGBA => parseColor(shade(c, k));
const mod = (n: number, m: number): number => ((n % m) + m) % m;

interface Placa {
  lado: number;
  alto?: number;
  colores: readonly [string, ...string[]];
  /** Desfase horizontal de las filas impares. */
  desfase?: number;
  /** Remaches en las esquinas de cada placa. */
  remaches?: boolean;
}

/** Placas con junta oscura, borde claro y tono propio. */
function placas({ lado, alto = lado, colores, desfase = 0, remaches = false }: Placa, seed: number): Pintor {
  const tonos = colores.map((c) => ({ base: tono(c), claro: tono(c, 0.03), junta: tono(c, -0.09), mota: tono(c, -0.025), remache: tono(c, -0.16) }));
  const primero = tonos[0];
  return (x, y) => {
    const fila = Math.floor(y / alto);
    const px = x + (mod(fila, 2) === 1 ? desfase : 0);
    const col = Math.floor(px / lado);
    const ix = mod(px, lado);
    const iy = mod(y, alto);
    const t = tonos[h3(col, fila, 1, seed) % tonos.length] ?? primero;
    if (t === undefined) return parseColor("#cccccc");
    if (ix === lado - 1 || iy === alto - 1) return t.junta;
    if (remaches && (ix === 2 || ix === lado - 4) && (iy === 2 || iy === alto - 4)) return t.remache;
    if (ix === 0 || iy === 0) return t.claro;
    return h3(x, y, 2, seed) % 53 === 0 ? t.mota : t.base;
  };
}

/** Placa grande con una pista de circuito en algunas. */
function circuito(seed: number): Pintor {
  const base = placas({ lado: 32, colores: ["#e9edf1", "#e4e9ee"] }, seed);
  const pista = parseColor("#c0e2e1");
  const nodo = parseColor("#8fd3ce");
  return (x, y) => {
    const tipo = h3(x >> 5, y >> 5, 7, seed) % 7;
    const ix = mod(x, 32);
    const iy = mod(y, 32);
    if (tipo === 0 && ((iy === 15 && ix > 3 && ix < 20) || (ix === 20 && iy >= 15 && iy < 27))) return pista;
    if (tipo === 0 && ((Math.abs(ix - 3) < 2 && Math.abs(iy - 15) < 2) || (Math.abs(ix - 20) < 2 && Math.abs(iy - 27) < 2))) return nodo;
    return base(x, y);
  };
}

function alfombraModular({ seed, tint, tint2 }: FloorOpts): Pintor {
  const a = tint ?? "#bccbdc";
  const b = tint2 ?? shade(a, -0.03);
  const base = placas({ lado: 16, colores: [mix(a, b, 0.2), mix(a, b, 0.7)] }, seed);
  const marca = tono(a, -0.07);
  return (x, y) => {
    const ix = mod(x, 16);
    const iy = mod(y, 16);
    // Rejilla antideslizante: cuatro guiones que alternan de dirección.
    const [u, v] = mod((x >> 4) + (y >> 4), 2) === 0 ? [ix, iy] : [iy, ix];
    return (v === 5 || v === 9) && ((u > 3 && u < 7) || (u > 8 && u < 12)) ? marca : base(x, y);
  };
}

function cesped(seed: number): Pintor {
  const tonos = ["#79ad63", "#77ab61", "#7bb065"].map((c) => tono(c));
  const brizna = tono("#79ad63", 0.09);
  const sombra = tono("#79ad63", -0.08);
  const flor = [parseColor("#ffffff"), parseColor("#ffd36b"), parseColor("#8fe3ff")] as const;
  return (x, y) => {
    const n = h3(x, y, 3, seed);
    if (n % 1301 === 0) return flor[(n >>> 8) % 3] ?? flor[0];
    if (n % 19 === 0) return brizna;
    if (n % 23 === 0) return sombra;
    return tonos[h3(x >> 4, y >> 4, 4, seed) % 3] ?? sombra;
  };
}

function calle(seed: number): Pintor {
  const tonos = [tono("#4a5262"), tono("#4f5768"), tono("#444c5b")] as const;
  return (x, y) => tonos[h3(x, y, 5, seed) % 11 === 0 ? 1 + (h3(x, y, 6, seed) % 2) : 0] ?? tonos[0];
}

function pintorDe(kind: FloorKind, o: FloorOpts): Pintor {
  switch (kind) {
    case "carpet":
      return alfombraModular(o);
    case "wood":
      return placas({ lado: 48, alto: 8, colores: ["#d3aa80", "#cda277", "#d8b18a"], desfase: 24 }, o.seed);
    case "tile_check":
      return (x, y) => placasDamero(x, y);
    case "tile_white":
      return placas({ lado: 8, colores: ["#e6f1f4", "#deecf0"] }, o.seed);
    case "concrete":
      return placas({ lado: 32, colores: ["#d3dae2", "#cdd5de", "#d8dee5"], remaches: true }, o.seed);
    case "marble":
      return circuito(o.seed);
    case "grass":
      return cesped(o.seed);
    case "sidewalk":
      return placas({ lado: 16, colores: ["#c9ced6", "#c3c9d2", "#cfd4db"] }, o.seed);
    case "street":
      return calle(o.seed);
  }
}

const DAMERO = [
  { base: tono("#edf1f3"), junta: tono("#edf1f3", -0.06) },
  { base: tono("#bfd6df"), junta: tono("#bfd6df", -0.06) },
] as const;

function placasDamero(x: number, y: number): RGBA {
  const t = DAMERO[mod(Math.floor(x / 8) + Math.floor(y / 8), 2) === 0 ? 0 : 1];
  return mod(x, 8) === 7 || mod(y, 8) === 7 ? t.junta : t.base;
}

export function bloqueDeSuelo(kind: FloorKind, cx: number, cy: number, o: FloorOpts): PixelBuf {
  const b = new PixelBuf(CHUNK_PX, CHUNK_PX);
  const pintar = pintorDe(kind, o);
  for (let y = 0; y < CHUNK_PX; y++) for (let x = 0; x < CHUNK_PX; x++) b.put(x, y, pintar(cx * CHUNK_PX + x, cy * CHUNK_PX + y));
  return b;
}

/** Alfombra: plataforma acolchada con borde iluminado. */
export function alfombra(w: number, h: number, color: string): PixelBuf {
  const b = new PixelBuf(w, h);
  b.rect(0, 0, w, h, shade(color, -0.1));
  b.rect(1, 1, w - 2, h - 2, shade(color, 0.18));
  b.rect(2, 2, w - 4, h - 4, color);
  for (let y = 5; y < h - 4; y += 4) for (let x = 5 + (y % 8); x < w - 4; x += 8) b.hline(x, Math.min(w - 5, x + 3), y, shade(color, 0.05));
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]] as const) b.clear(x, y);
  return b;
}

