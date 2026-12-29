// Exterior de la estación (puro): vegetación en módulos, farolas, mobiliario y vehículos. Mismos anclajes que Habblaud.
import { ramp, shade, type Ramp } from "../habblaud/art/core/color";
import { PixelBuf } from "../habblaud/art/core/pixbuf";
import type { BufSprite } from "../habblaud/art/core/sprite";
import { LUZ, MAT, tira } from "./muebles/kit";

const VERDES = ["#58a866", "#4b9f7a", "#74b35a"] as const;

function hoja(seed: number): Ramp {
  return ramp(VERDES[seed % VERDES.length] ?? "#58a866", 0.08);
}

function terminar(b: PixelBuf, ax: number, ay: number, sombra: number): BufSprite {
  b.outline();
  b.shadow(ax, ay, sombra, 2.5, "#1c2434", 0.25);
  return { buf: b, ax, ay };
}

function copa(b: PixelBuf, cx: number, cy: number, r: number, m: Ramp): void {
  b.ellipse(cx, cy, r, r, m.dk);
  b.ellipse(cx - 0.6, cy - 0.8, r - 1.2, r - 1.4, m.base);
  b.ellipse(cx - r * 0.3, cy - r * 0.4, r * 0.5, r * 0.4, m.lt);
}

function tronco(b: PixelBuf, x: number, y0: number, y1: number): void {
  b.rect(x, y0, 4, y1 - y0 + 1, MAT.acero.base);
  b.vline(x, y0, y1, MAT.acero.hi);
  b.vline(x + 3, y0, y1, MAT.acero.dd);
  for (let y = y0 + 3; y < y1; y += 5) b.hline(x, x + 3, y, MAT.grafito.lt);
}

function arbol(seed: number): BufSprite {
  const b = new PixelBuf(36, 48);
  const m = hoja(seed);
  tronco(b, 16, 24, 43);
  b.rect(13, 42, 10, 3, MAT.grafito.base);
  const s = seed % 3;
  copa(b, 11, 21 - s, 7, m);
  copa(b, 25, 20 + s, 7, m);
  copa(b, 18, 13, 10, m);
  for (const [x, y] of [[14, 9], [24, 17], [9, 20]] as const) b.set(x, y, LUZ.ambar);
  return terminar(b, 18, 45, 11);
}

function pino(seed: number): BufSprite {
  const b = new PixelBuf(28, 48);
  const m = ramp(shade(hoja(seed).base, -0.1), 0.08);
  tronco(b, 12, 36, 44);
  // Tres conos apilados con el borde inferior marcado.
  for (const [base, medio] of [[39, 12], [29, 9], [19, 7]] as const) {
    const alto = 14;
    for (let i = 0; i < alto; i++) {
      const ancho = Math.round((medio * (i + 1)) / alto);
      b.hline(14 - ancho, 13 + ancho, base - alto + i, i > alto - 3 ? m.dk : m.base);
      b.hline(14 - ancho, 14 - Math.ceil(ancho / 2), base - alto + i, i > alto - 3 ? m.base : m.lt);
    }
  }
  b.rect(13, 3, 2, 3, LUZ.cian);
  return terminar(b, 14, 45, 9);
}

function arbusto(seed: number): BufSprite {
  const b = new PixelBuf(22, 16);
  const m = hoja(seed);
  copa(b, 7, 9, 4.5, m);
  copa(b, 15, 9, 4.5, m);
  copa(b, 11, 7, 5, m);
  if (seed % 2 === 0) for (const x of [7, 11, 15]) b.set(x, 7, "#f28aa5");
  return terminar(b, 11, 13, 9);
}

function jardinera(seed: number): BufSprite {
  const b = new PixelBuf(30, 14);
  b.rect(1, 6, 28, 7, MAT.blanco.base);
  b.hline(1, 28, 6, MAT.blanco.hi);
  b.hline(1, 28, 12, MAT.blanco.dd);
  tira(b, 3, 26, 10, LUZ.cian);
  const colores = ["#f28aa5", LUZ.ambar, "#ffffff", LUZ.azul] as const;
  for (let i = 0; i < 9; i++) {
    const x = 3 + i * 3;
    const y = 2 + ((i * 5 + seed) % 3);
    b.vline(x, y + 1, 5, MAT.hoja.dk);
    b.rect(x - 1, y, 2, 2, colores[(i + seed) % colores.length]);
  }
  b.outline();
  return { buf: b, ax: 15, ay: 13 };
}

function seto(seed: number): BufSprite {
  const b = new PixelBuf(34, 16);
  const m = hoja(seed);
  b.rect(1, 4, 32, 9, m.base);
  b.rect(2, 3, 30, 3, m.lt);
  b.hline(1, 32, 12, m.dd);
  for (let x = 3 + (seed % 3); x < 32; x += 4) b.set(x, 7 + (x % 3), m.dk);
  return terminar(b, 17, 13, 15);
}

function farola(): BufSprite {
  const b = new PixelBuf(10, 36);
  b.vline(4, 8, 33, MAT.acero.lt);
  b.vline(5, 8, 33, MAT.grafito.base);
  b.rect(1, 2, 8, 2, MAT.grafito.lt);
  b.rect(2, 4, 6, 3, "#ffe9a8");
  b.hline(3, 5, 4, "#fffbe6");
  b.hline(2, 7, 33, MAT.grafito.dk);
  return terminar(b, 5, 34, 4);
}

function banco(): BufSprite {
  const b = new PixelBuf(26, 14);
  for (const x of [4, 20]) b.rect(x, 8, 2, 4, MAT.grafito.base);
  b.rect(1, 1, 24, 3, MAT.turquesa.base);
  b.hline(1, 24, 1, MAT.turquesa.hi);
  b.rect(1, 6, 24, 3, MAT.blanco.base);
  b.hline(1, 24, 8, MAT.blanco.dd);
  return terminar(b, 13, 12, 11);
}

function roca(seed: number): BufSprite {
  const b = new PixelBuf(16, 12);
  copa(b, 8, 7, 4 + (seed % 2) * 0.5, ramp("#9aa5b5", 0.08));
  return terminar(b, 8, 11, 5);
}

/** Mesa con techo de paneles solares. */
function sombrilla(seed: number): BufSprite {
  const b = new PixelBuf(32, 34);
  const m = [MAT.azul, MAT.turquesa, MAT.cobre][seed % 3] ?? MAT.azul;
  for (const x of [2, 24]) {
    b.rect(x, 24, 6, 5, m.base);
    b.hline(x, x + 5, 24, m.hi);
  }
  b.rect(10, 24, 12, 5, MAT.blanco.base);
  b.hline(10, 21, 24, MAT.blanco.hi);
  b.rect(15, 14, 2, 11, MAT.acero.dk);
  b.rect(1, 3, 30, 11, MAT.acero.lt);
  b.rect(2, 4, 28, 9, "#2b4a80");
  for (let x = 2; x < 30; x += 7) b.vline(x, 4, 12, "#7fa6dd");
  b.hline(2, 29, 8, "#7fa6dd");
  b.hline(4, 8, 5, "#a9c8f0");
  return terminar(b, 16, 29, 12);
}

/** Tótem de entrada con la cara de un robot. */
function totem(): BufSprite {
  const b = new PixelBuf(14, 34);
  b.rect(2, 2, 10, 29, MAT.grafito.base);
  b.vline(2, 2, 30, MAT.grafito.hi);
  b.rect(3, 5, 8, 8, "#17212f");
  for (const x of [4, 8]) b.rect(x, 7, 2, 3, LUZ.cian);
  b.hline(6, 7, 11, LUZ.cian);
  tira(b, 3, 10, 17, LUZ.ambar);
  for (const y of [21, 24]) b.hline(4, 9, y, MAT.acero.base);
  b.rect(1, 31, 12, 2, MAT.acero.dk);
  return terminar(b, 7, 32, 6);
}

const OBJETOS: Readonly<Record<string, (seed: number) => BufSprite>> = {
  tree: arbol, pine: pino, bush: arbusto, flowers: jardinera, hedge: seto, lamp: farola, bench: banco, rock: roca,
  parasol: sombrilla, totem,
};

export const TIPOS_DE_EXTERIOR = Object.keys(OBJETOS);

/** null para los tipos que dibuja el propio mundo (el pavimento). */
export function objetoExterior(kind: string, seed: number): BufSprite | null {
  return OBJETOS[kind]?.(seed % 7) ?? null;
}

const VEHICULOS = ["#e0685f", "#4d8fd6", "#e6ebf1", "#f0b93f", "#36b3a8", "#5f6c86"] as const;

/** Cápsula que levita, mirando a la derecha. */
export function vehiculo(variante: number, flip: boolean): BufSprite {
  const b = new PixelBuf(36, 20);
  const m = ramp(VEHICULOS[variante % VEHICULOS.length] ?? "#4d8fd6", 0.08);
  b.rect(3, 7, 30, 7, m.base);
  b.rect(8, 3, 18, 5, m.base);
  b.hline(8, 25, 3, m.hi);
  b.hline(3, 32, 7, m.lt);
  b.rect(3, 12, 30, 2, m.dk);
  b.rect(11, 4, 14, 4, "#27405f");
  b.hline(12, 16, 4, "#a9d8ef");
  b.vline(18, 4, 7, m.dk);
  b.rect(32, 9, 2, 2, "#fff3c4");
  b.rect(2, 9, 1, 2, LUZ.rojo);
  b.outline();
  tira(b, 6, 29, 16, LUZ.cian);
  b.shadow(18, 17.5, 15, 2, "#1c2434", 0.3);
  return { buf: flip ? b.flipped() : b, ax: 18, ay: 17 };
}
