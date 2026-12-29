// Montado en la pared norte. y = 0 en el rodapié; la cara de la pared va de -28 a 0.
import { rectAt, wallSheet, type BufFurniture, type BufSprite } from "../../habblaud/art/core/sprite";
import { shade } from "../../habblaud/art/core/color";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { bloque, brote, HUECO, LUZ, MAT, pantalla, tira, tornillos, VIDRIO } from "./kit";

const SOMBRA = "rgba(30,34,52,0.16)";

function cerrarPared(s: BufSprite, x: number, y: number, w: number, h: number): BufFurniture {
  const b = s.buf;
  b.outline();
  for (let yy = y; yy <= y + h + 1; yy++) b.under(x + w + 1, yy, SOMBRA);
  for (let xx = x; xx <= x + w + 1; xx++) b.under(xx, y + h + 1, SOMBRA);
  return { base: s };
}

function marco(b: PixelBuf, x: number, y: number, w: number, h: number): void {
  b.rect(x, y, w, h, MAT.acero.base);
  b.hline(x, x + w - 1, y, MAT.acero.hi);
  b.vline(x, y, y + h - 1, MAT.acero.lt);
  b.vline(x + w - 1, y, y + h - 1, MAT.acero.dk);
  b.hline(x, x + w - 1, y + h - 1, MAT.acero.dd);
}

export function tablero(): BufFurniture {
  const s = wallSheet(3);
  const b = s.buf;
  marco(b, 2, -27, 44, 19);
  b.rect(3, -26, 42, 17, "#f4f8fb");
  tornillos(b, 2, -27, 44, 19, MAT.acero);
  b.rect(6, -8, 36, 2, MAT.grafito.base);
  for (const [i, c] of [LUZ.rojo, LUZ.ambar, LUZ.verde].entries()) b.set(10 + i * 3, -8, c);
  s.rects = { board: rectAt(s, 4, -25, 40, 15) };
  return cerrarPared(s, 2, -27, 44, 20);
}

export function ventana(): BufFurniture {
  const s = wallSheet(2);
  const b = s.buf;
  // El vidrio queda transparente: el mundo dibuja antes el cielo.
  const m = MAT.blanco;
  for (const [x, y, w, h] of [[2, -27, 28, 2], [2, -10, 28, 2], [2, -27, 2, 19], [28, -27, 2, 19]] as const) b.rect(x, y, w, h, m.base);
  b.hline(2, 29, -27, m.hi);
  b.vline(29, -27, -9, m.dd);
  for (const [x, y] of [[4, -25], [27, -25], [4, -11], [27, -11]] as const) b.set(x, y, m.base);
  for (const x of [12, 22]) b.line(x, -25, x - 7, -11, "rgba(255,255,255,0.26)");
  b.rect(1, -8, 30, 2, MAT.acero.lt);
  tira(b, 3, 28, -7, LUZ.cian);
  s.rects = { glass: rectAt(s, 4, -25, 24, 15) };
  return cerrarPared(s, 2, -27, 28, 20);
}

export function reloj(): BufFurniture {
  const s = wallSheet(1);
  marco(s.buf, 1, -28, 14, 14);
  s.buf.rect(2, -27, 12, 12, VIDRIO);
  s.rects = { face: rectAt(s, 2, -27, 12, 12) };
  return cerrarPared(s, 1, -28, 14, 14);
}

/** Dibujos de 10 × 12 de los carteles. */
const CARTELES: Readonly<Record<string, { fondo: string; filas: readonly string[]; pal: Readonly<Record<string, string>> }>> = {
  code: {
    fondo: VIDRIO,
    filas: ["", ".a..aa.b..", "..bb.a....", "..c.bbb...", "...aa.c...", ".b..cc....", "..aaa.b...", ".c.b......", ".aa..bb..."],
    pal: { a: LUZ.cian, b: LUZ.ambar, c: "#f28aa5" },
  },
  coffee: {
    fondo: "#f6dcae",
    filas: ["", "...kk.....", "..kkkk.kk.", ".oooooook.", ".ohoooo...", ".oooooo...", ".okkkko...", ".oooooo...", "..........", ".kkkkkkkk."],
    pal: { k: "#4c576d", o: "#cf8a58", h: "#f3c39b" },
  },
  rocket: {
    fondo: "#24325a",
    filas: [".s......s.", "....ww....", "...wwww...", "s..wccw...", "...wwww..s", "..rwwwwr..", "..r.ff.r..", "....ff....", ".s..y...s.", "....y....."],
    pal: { s: "#f7e7a1", w: "#e6ebf1", c: LUZ.cian, r: LUZ.rojo, f: "#ff9d4a", y: "#ffd36b" },
  },
  cat: {
    fondo: "#f7c9d4",
    filas: ["", ".g......g.", ".gg....gg.", ".gggggggg.", ".gvvvvvvg.", ".gvcvvcvg.", ".gvvvvvvg.", ".gggggggg.", "..gg..gg.."],
    pal: { g: "#7f8ca0", v: VIDRIO, c: LUZ.cian },
  },
  bug: {
    fondo: "#ffd86b",
    filas: ["", "..k....k..", "...kkkk...", ".k.gggg.k.", "..kgkgkk..", ".k.gggg.k.", "..kgkgkk..", ".k.gggg.k.", "....gg...."],
    pal: { k: "#33405a", g: "#3fa07c" },
  },
  ship_it: {
    fondo: "#bfe6ee",
    filas: ["", "....a.....", "...aaa....", "..aaaaa...", "....a.....", "....a.....", ".bbbbbbbb.", ".bccbbccb.", ".bbbbbbbb.", ".bbbbbbbb."],
    pal: { a: "#3fa07c", b: "#cf8a58", c: "#f3d5b5" },
  },
};

export function cartel(variante: string | undefined): BufFurniture {
  const s = wallSheet(1);
  const b = s.buf;
  const c = CARTELES[variante ?? "code"] ?? CARTELES["code"];
  b.rect(2, -28, 12, 16, MAT.grafito.base);
  b.hline(2, 13, -28, MAT.grafito.hi);
  if (c !== undefined) {
    b.rect(3, -27, 10, 14, c.fondo);
    b.stamp(c.filas, 3, -26, c.pal);
  }
  return cerrarPared(s, 2, -28, 12, 16);
}

/** Lienzo con un paisaje de otro planeta. */
export function cuadro(semilla: number): BufFurniture {
  const s = wallSheet(2);
  const b = s.buf;
  marco(b, 3, -27, 26, 17);
  const rojo = semilla % 2 === 0;
  for (let i = 0; i < 13; i++) b.hline(5, 26, -25 + i, shade(rojo ? "#f0a878" : "#6d7fd0", 0.08 - i * 0.012));
  b.ellipse(21, -21, 3, 3, rojo ? "#fff0c8" : "#d8e4ff");
  b.hline(16, 25, -20, rojo ? "#c96f52" : "#a9b8f0");
  for (let x = 0; x < 22; x++) {
    const alto = Math.round(3 + 2 * Math.sin(x * 0.5 + semilla) + Math.sin(x * 1.4));
    b.vline(5 + x, -13 - alto, -13, rojo ? "#a34f4a" : "#3d4a8c");
  }
  b.set(10, -17, LUZ.cian);
  s.rects = { art: rectAt(s, 5, -25, 22, 13) };
  return cerrarPared(s, 3, -27, 26, 17);
}

export function televisor(): BufFurniture {
  const s = wallSheet(2);
  const b = s.buf;
  b.rect(1, -27, 30, 18, MAT.grafito.dk);
  b.hline(1, 30, -27, MAT.grafito.hi);
  b.rect(2, -26, 28, 15, VIDRIO);
  tira(b, 11, 20, -10, LUZ.cian);
  s.rects = { tv: rectAt(s, 2, -26, 28, 15) };
  return cerrarPared(s, 1, -27, 30, 18);
}

export function interruptor(variante: string | undefined): BufFurniture {
  const s = wallSheet(1);
  const b = s.buf;
  const on = (variante ?? "on") === "on";
  b.rect(6, -19, 5, 7, MAT.blanco.lt);
  b.vline(10, -19, -13, MAT.blanco.dd);
  b.rect(7, -17, 3, 3, on ? LUZ.cian : MAT.grafito.lt);
  b.set(7, -17, on ? "#ffffff" : MAT.grafito.hi);
  b.outline();
  return { base: s };
}

/** Compuerta del ascensor: dos hojas que se abren 3 px por estado. */
export function ascensor(estado: number): BufFurniture {
  const s = wallSheet(2, 2);
  const b = s.buf;
  b.rect(0, -28, 32, 28, MAT.grafito.base);
  b.hline(0, 31, -28, MAT.grafito.hi);
  b.vline(31, -28, -1, MAT.grafito.dd);
  const abierto = estado > 0;
  pantalla(b, 9, -27, 14, 3);
  b.hline(12, 19, -26, abierto ? LUZ.verde : LUZ.azul);
  b.rect(3, -23, 26, 23, "#d8edf2");
  b.rect(3, -23, 26, 3, "#ffffff");
  b.rect(3, -4, 26, 4, MAT.acero.dk);
  b.vline(15, -18, -6, LUZ.cian);
  b.vline(16, -18, -6, LUZ.cian);
  const hoja = 13 - estado * 3;
  for (const izquierda of [true, false]) {
    const x = izquierda ? 3 : 29 - hoja;
    b.rect(x, -23, hoja, 23, MAT.blanco.base);
    b.vline(x, -23, -1, MAT.blanco.hi);
    b.vline(x + hoja - 1, -23, -1, MAT.blanco.dd);
    if (hoja < 4) continue;
    // Franjas de seguridad en la parte baja.
    for (let i = 1; i < hoja - 1; i++) b.rect(x + i, -7, 1, 3, Math.floor((i + (izquierda ? 0 : 1)) / 2) % 2 === 0 ? LUZ.ambar : MAT.grafito.base);
    b.hline(x + 1, x + hoja - 2, -15, MAT.acero.base);
  }
  b.set(30, -14, abierto ? LUZ.verde : LUZ.azul);
  b.outline();
  return { base: s };
}

export function marcoPuerta(): BufFurniture {
  const s = wallSheet(2, 3);
  const b = s.buf;
  for (const x of [-2, 31]) {
    b.rect(x, -27, 3, 27, MAT.acero.base);
    b.vline(x, -27, -1, MAT.acero.hi);
    b.vline(x + 2, -27, -1, MAT.acero.dd);
    b.vline(x + 1, -20, -12, LUZ.cian);
  }
  b.rect(-2, -30, 36, 3, MAT.acero.lt);
  b.hline(-2, 33, -30, MAT.acero.hi);
  tira(b, 12, 19, -28, LUZ.cian);
  b.outline();
  return { base: s };
}

export function placa(): BufFurniture {
  const s = wallSheet(3);
  const b = s.buf;
  b.rect(3, -28, 42, 11, MAT.grafito.base);
  b.hline(3, 44, -28, MAT.grafito.hi);
  // Fondo claro: el mundo escribe el nombre en oscuro.
  b.rect(5, -27, 38, 9, "#eef6f7");
  b.vline(4, -26, -19, LUZ.cian);
  b.vline(43, -26, -19, LUZ.cian);
  s.rects = { sign: rectAt(s, 7, -26, 34, 7) };
  return cerrarPared(s, 3, -28, 42, 11);
}

export function espejo(): BufFurniture {
  const s = wallSheet(1);
  const b = s.buf;
  marco(b, 2, -28, 12, 14);
  b.rect(3, -27, 10, 12, "#c9e9ef");
  b.line(10, -27, 5, -16, "#f4feff");
  b.vline(3, -26, -17, LUZ.cian);
  s.rects = { glass: rectAt(s, 3, -27, 10, 12) };
  return cerrarPared(s, 2, -28, 12, 14);
}

export function repisa(semilla: number): BufFurniture {
  const s = wallSheet(2);
  const b = s.buf;
  for (const y of [-19, -9]) {
    b.rect(1, y, 30, 2, MAT.acero.lt);
    b.hline(1, 30, y + 1, MAT.acero.dd);
    tira(b, 4, 27, y + 2, LUZ.cian);
  }
  brote(b, 6, -20, 3);
  bloque(b, 12 + (semilla % 3) * 2, -25, 6, 2, 4, MAT.cobre);
  b.rect(24, -24, 4, 5, MAT.azul.base);
  b.set(25, -22, LUZ.cian);
  // Cabeza de robot de repuesto.
  const x = 4 + (semilla % 3) * 4;
  b.rect(x, -15, 7, 6, MAT.blanco.base);
  b.rect(x + 1, -13, 5, 2, HUECO);
  b.set(x + 2, -13, LUZ.ambar);
  b.set(x + 4, -13, LUZ.ambar);
  b.rect(22, -13, 6, 4, MAT.turquesa.base);
  b.hline(22, 27, -13, MAT.turquesa.hi);
  b.outline();
  return { base: s };
}
