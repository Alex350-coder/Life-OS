// Salas de los agentes: consolas, asientos, archivos, plantas, mamparas y equipos.
import { floorSheet, rectAt, type BufFurniture, type BufSprite } from "../../habblaud/art/core/sprite";
import { ramp, type Ramp } from "../../habblaud/art/core/color";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { contact, pick, rngOf, staticScreen, topFace, underRect } from "../../habblaud/art/furniture/kit";
import { bloque, brote, cerrar, HUECO, LUZ, MAT, sinCostura, tira, tornillos, VIDRIO } from "./kit";

type Caja = { x: number; y: number; w: number; h: number };
const PIEZAS = [LUZ.cian, LUZ.ambar, LUZ.rojo, LUZ.azul, LUZ.verde] as const;

function materialMesa(variante: string | undefined): Ramp {
  if (variante === "white") return MAT.blanco;
  return variante === "dark" ? MAT.grafito : MAT.arena;
}

function cuerpoMesa(b: PixelBuf, m: Ramp, detras: boolean): void {
  if (detras) {
    b.rect(2, 8, 28, 6, MAT.acero.base);
    b.hline(2, 29, 8, MAT.acero.dk);
    tira(b, 6, 25, 11, LUZ.cian);
  } else {
    b.rect(19, 8, 9, 7, MAT.acero.base);
    for (const y of [8, 11]) b.hline(19, 27, y, MAT.acero.dd);
    b.set(23, 10, LUZ.cian);
    b.set(23, 13, LUZ.ambar);
  }
  // Dos columnas hidráulicas.
  for (const x of [1, 28]) {
    b.rect(x, 8, 3, 7, MAT.grafito.base);
    b.vline(x, 8, 14, MAT.grafito.hi);
    b.hline(x - 1, x + 3, 15, MAT.grafito.dk);
  }
  topFace(b, 0, -6, 32, 12, m);
  b.hline(0, 31, 6, m.base);
  b.hline(0, 31, 7, m.dd);
  tornillos(b, 1, -5, 30, 9, m);
}

/** Monitor curvo sobre un brazo; devuelve el rectángulo de la pantalla. */
function monitor(b: PixelBuf, x: number, y: number, w: number, h: number): Caja {
  b.rect(x + 1, y, w - 2, h, MAT.blanco.base);
  b.vline(x, y + 1, y + h - 2, MAT.blanco.lt);
  b.vline(x + w - 1, y + 1, y + h - 2, MAT.blanco.dd);
  b.hline(x + 1, x + w - 2, y, MAT.blanco.hi);
  b.rect(x + 1, y + 1, w - 2, h - 2, "#22324f");
  const c = x + Math.floor(w / 2);
  b.rect(c - 1, y + h, 2, 2, MAT.grafito.base);
  b.hline(c - 3, c + 2, y + h + 2, MAT.grafito.lt);
  b.set(x + w - 3, y + h - 1, LUZ.verde);
  return { x: x + 1, y: y + 1, w: w - 2, h: h - 2 };
}

function teclado(b: PixelBuf, x: number, y: number): void {
  b.rect(x, y, 11, 3, MAT.grafito.lt);
  for (let i = 1; i < 10; i += 2) b.set(x + i, y + (i % 4 === 1 ? 0 : 1), LUZ.cian);
  b.hline(x, x + 10, y + 2, MAT.grafito.dk);
}

function engranaje(b: PixelBuf, x: number, y: number, m: Ramp): void {
  b.rect(x + 1, y, 3, 5, m.base);
  b.rect(x, y + 1, 5, 3, m.base);
  b.hline(x + 1, x + 3, y, m.hi);
  b.set(x + 2, y + 2, HUECO);
}

function lata(b: PixelBuf, x: number, y: number, color: string): void {
  const m = ramp(color, 0.09);
  b.rect(x, y, 3, 4, m.base);
  b.hline(x, x + 2, y, MAT.acero.hi);
  b.vline(x + 2, y + 1, y + 3, m.dk);
}

function mando(b: PixelBuf, x: number, y: number): void {
  b.rect(x, y, 5, 3, MAT.grafito.base);
  b.set(x + 1, y + 1, LUZ.rojo);
  b.set(x + 3, y + 1, LUZ.azul);
}

/** Lo que hay sobre la consola, según la semilla (6 variantes). */
function sobreMesa(b: PixelBuf, semilla: number): { principal: Caja; segunda?: Caja } {
  const color = pick(rngOf(semilla, 11), PIEZAS);
  const v = semilla % 6;
  if (v === 1 || v === 4) {
    const principal = monitor(b, 2, -17, 16, 11);
    const segunda = monitor(b, 18, -16, 13, 10);
    staticScreen(b, segunda, v === 1 ? "sheet" : "chart", semilla);
    teclado(b, 6, -1);
    if (v === 1) lata(b, 26, -2, color);
    else engranaje(b, 24, -1, MAT.cobre);
    return { principal, segunda };
  }
  if (v === 2) {
    const principal = monitor(b, 5, -17, 16, 11);
    const segunda = { x: 23, y: -8, w: 7, h: 4 };
    b.rect(22, -9, 9, 6, MAT.grafito.base);
    staticScreen(b, segunda, "ide", semilla);
    b.rect(21, -3, 11, 2, MAT.acero.lt);
    teclado(b, 8, -1);
    return { principal, segunda };
  }
  const principal = monitor(b, 8, -17, 16, 11);
  teclado(b, 11, -1);
  if (v === 3) engranaje(b, 2, -3, MAT.cobre);
  else lata(b, 3, -3, color);
  if (v === 5) mando(b, 25, -2);
  else {
    brote(b, 27, -1, 4);
    b.rect(25, 0, 5, 3, MAT.blanco.base);
    b.hline(25, 29, 2, MAT.blanco.dd);
  }
  return { principal };
}

export function consola(variante: string | undefined, semilla: number): BufFurniture {
  const s = floorSheet(2, 1, 20);
  cuerpoMesa(s.buf, materialMesa(variante), false);
  const { principal: p, segunda: q } = sobreMesa(s.buf, semilla);
  const f = cerrar(s, 32);
  underRect(s.buf, 3, 8, 26, 7, "rgba(30,34,52,0.2)");
  s.rects = { screen: rectAt(s, p.x, p.y, p.w, p.h), ...(q === undefined ? {} : { screen2: rectAt(s, q.x, q.y, q.w, q.h) }) };
  return f;
}

function monitorDetras(b: PixelBuf, x: number, y: number, w: number): void {
  const m = MAT.blanco;
  b.rect(x, y, w, 10, m.base);
  b.hline(x, x + w - 1, y, m.hi);
  b.vline(x + w - 1, y, y + 9, m.dd);
  b.vline(x, y + 1, y + 9, m.dk);
  b.hline(x, x + w - 1, y + 9, MAT.grafito.lt);
  const c = x + Math.floor(w / 2);
  b.rect(c - 2, y + 4, 4, 3, m.lt);
  b.hline(c - 1, c, y + 5, LUZ.cian);
  b.rect(c - 1, y + 10, 2, 2, MAT.grafito.base);
}

export function consolaDetras(variante: string | undefined, semilla: number): BufFurniture {
  const s = floorSheet(2, 1, 12);
  const b = s.buf;
  cuerpoMesa(b, materialMesa(variante), true);
  const color = pick(rngOf(semilla, 12), PIEZAS);
  if (semilla % 4 === 1) {
    monitorDetras(b, 2, -7, 14);
    monitorDetras(b, 17, -7, 13);
  } else {
    monitorDetras(b, 8, -7, 16);
    lata(b, 2, -1, color);
    if (semilla % 4 === 2) engranaje(b, 26, -1, MAT.cobre);
    else mando(b, 26, 0);
  }
  return cerrar(s, 32);
}

const SILLAS: Readonly<Record<string, string>> = { black: "#4c576d", blue: "#4d7fc4", red: "#d9645c", green: "#3fa07c", gray: "#96a2b3" };

function rampSilla(variante: string | undefined): Ramp {
  return ramp(SILLAS[variante ?? "black"] ?? "#4c576d", 0.07);
}

/** Base flotante: anillo de luz en lugar de ruedas. */
function baseFlotante(b: PixelBuf): void {
  b.rect(7, 9, 2, 4, MAT.acero.base);
  b.vline(8, 9, 12, MAT.acero.dd);
  b.ellipse(8, 14, 5, 2, MAT.grafito.base);
  b.hline(5, 10, 14, LUZ.cian);
}

function asiento(b: PixelBuf, m: Ramp): void {
  b.rect(2, 5, 12, 5, m.lt);
  b.hline(3, 12, 5, m.hi);
  b.hline(2, 13, 9, m.dk);
  b.hline(3, 12, 10, m.dd);
}

export function silla(variante: string | undefined): BufFurniture {
  const m = rampSilla(variante);
  const s = floorSheet(1, 1, 6);
  baseFlotante(s.buf);
  asiento(s.buf, m);
  const { base } = cerrar(s, 16);
  const front = floorSheet(1, 1, 6);
  const f = front.buf;
  // Respaldo bajo: deja ver hombros y brazos.
  f.rect(4, 7, 8, 6, m.base);
  f.hline(5, 10, 6, m.hi);
  f.vline(4, 7, 11, m.lt);
  f.vline(11, 7, 12, m.dk);
  f.hline(6, 9, 9, LUZ.cian);
  f.hline(4, 11, 12, m.dd);
  f.outline();
  return { base, front };
}

export function sillaFrente(variante: string | undefined): BufFurniture {
  const m = rampSilla(variante);
  const s = floorSheet(1, 1, 10);
  const b = s.buf;
  baseFlotante(b);
  b.rect(3, -6, 10, 10, m.base);
  b.hline(4, 11, -7, m.hi);
  b.vline(3, -5, 3, m.lt);
  b.vline(12, -6, 3, m.dk);
  b.rect(5, -4, 6, 5, m.dk);
  tira(b, 6, 9, -5, LUZ.cian);
  asiento(b, m);
  for (const x of [1, 13]) b.rect(x, 3, 2, 4, MAT.grafito.lt);
  return cerrar(s, 16);
}

/** Armazón alto con repisas; devuelve la línea de apoyo de cada una. */
function armazon(s: BufSprite, w: number): number[] {
  const b = s.buf;
  bloque(b, 0, -21, w, 3, 34, MAT.blanco);
  b.rect(2, -17, w - 4, 31, HUECO);
  const repisas = [-8, 3, 14];
  for (const y of repisas) {
    b.hline(1, w - 2, y, MAT.acero.hi);
    b.hline(1, w - 2, y + 1, MAT.acero.dd);
  }
  return repisas;
}

/** Archivo de módulos de memoria. */
export function memoria(semilla: number, w: 16 | 32): BufFurniture {
  const s = floorSheet(w === 32 ? 2 : 1, 1, 22);
  const b = s.buf;
  const r = rngOf(semilla, w);
  for (const y of armazon(s, w)) {
    let x = 3;
    while (x < w - 4) {
      if (r() < 0.18 && x < w - 8) {
        engranaje(b, x, y - 5, MAT.cobre);
        x += 6;
        continue;
      }
      const alto = 6 + Math.floor(r() * 3);
      const m = pick(r, [MAT.azul, MAT.turquesa, MAT.cobre, MAT.acero, MAT.grafito]);
      b.rect(x, y - alto, 2, alto, m.lt);
      b.vline(x + 1, y - alto, y - 1, m.dk);
      b.set(x, y - alto + 1, pick(r, PIEZAS));
      x += 3;
    }
  }
  return cerrar(s, w);
}

export function archivador(): BufFurniture {
  const s = floorSheet(1, 1, 8);
  const b = s.buf;
  bloque(b, 1, -7, 14, 4, 19, MAT.acero);
  for (const y of [-2, 4, 10]) {
    b.rect(3, y, 10, 4, MAT.acero.lt);
    b.hline(3, 12, y + 4, MAT.acero.dd);
    b.hline(5, 8, y + 2, MAT.grafito.base);
    b.set(11, y + 1, LUZ.verde);
  }
  return cerrar(s, 16);
}

/** Impresora 3D con una pieza a medio hacer. */
export function impresora(): BufFurniture {
  const s = floorSheet(1, 1, 14);
  const b = s.buf;
  bloque(b, 0, 1, 16, 3, 12, MAT.blanco);
  b.rect(2, 7, 7, 2, HUECO);
  b.set(12, 8, LUZ.cian);
  b.rect(1, -11, 14, 2, MAT.grafito.lt);
  for (const x of [1, 13]) b.rect(x, -9, 2, 10, MAT.grafito.base);
  b.rect(3, -9, 10, 10, "#cfe4ef");
  b.rect(7, -9, 2, 4, MAT.acero.dd);
  b.set(8, -5, LUZ.ambar);
  b.rect(5, -2, 6, 3, MAT.cobre.lt);
  b.rect(6, -4, 4, 2, MAT.cobre.base);
  return cerrar(s, 16);
}

export function reciclador(): BufFurniture {
  const s = floorSheet(1, 1, 2);
  const b = s.buf;
  b.rect(4, 7, 8, 8, MAT.turquesa.base);
  b.vline(4, 7, 14, MAT.turquesa.lt);
  b.vline(11, 7, 14, MAT.turquesa.dk);
  b.ellipse(8, 6.5, 4.5, 2, MAT.turquesa.hi);
  b.ellipse(8, 6.6, 3.2, 1.2, HUECO);
  b.set(7, 6, MAT.cobre.lt);
  b.set(9, 6, MAT.acero.hi);
  b.rect(7, 10, 2, 2, MAT.blanco.hi);
  return cerrar(s, 16);
}

const FLORES: Readonly<Record<string, string>> = { flower: "#f28aa5", succulent: "#8fe3c8" };

export function plantaPequena(variante: string | undefined, semilla: number): BufFurniture {
  const s = floorSheet(1, 1, 10);
  const b = s.buf;
  bloque(b, 4, 8, 8, 2, 6, MAT.blanco);
  tira(b, 5, 10, 13, LUZ.cian);
  const alto = variante === "succulent" ? 4 : 8;
  brote(b, 8, 8, alto);
  brote(b, 6, 8, alto - 2, MAT.turquesa);
  brote(b, 10, 8, alto - 2 + (semilla % 2));
  const flor = FLORES[variante ?? ""];
  if (flor !== undefined) for (const [x, y] of [[8, 7 - alto], [5, 9 - alto], [11, 8 - alto]] as const) b.rect(x - 1, y, 2, 2, flor);
  return cerrar(s, 16);
}

/** Cápsula hidropónica alta. */
export function plantaAlta(variante: string | undefined, semilla: number): BufFurniture {
  const s = floorSheet(1, 1, 24, 6);
  const b = s.buf;
  bloque(b, 2, 7, 12, 3, 6, MAT.blanco);
  tira(b, 4, 11, 13, LUZ.verde);
  if (variante === "bonsai") {
    b.line(8, 6, 6, 1, MAT.cobre.dk, 2);
    for (const [cx, cy, rx] of [[4, -1, 4], [11, 0, 3.5], [8, -5, 5]] as const) {
      b.ellipse(cx, cy, rx, 2.8, MAT.hoja.dk);
      b.ellipse(cx - 0.5, cy - 0.8, rx - 1, 1.8, MAT.hoja.lt);
    }
    return cerrar(s, 16);
  }
  brote(b, 8, 7, variante === "palm" ? 22 : 18);
  brote(b, 5, 7, 11 + (semilla % 3), MAT.turquesa);
  brote(b, 11, 7, 13);
  if (variante === "monstera") {
    // Sin cápsula: hojas anchas.
    for (const [x, y] of [[-1, -8], [11, -11], [3, -15]] as const) {
      b.rect(x, y, 6, 4, MAT.hoja.base);
      b.hline(x, x + 4, y, MAT.hoja.hi);
      b.hline(x + 1, x + 4, y + 2, MAT.hoja.dd);
    }
    return cerrar(s, 16);
  }
  // Vidrio de la cápsula y tapa.
  b.rect(2, -18, 12, 25, "rgba(150,215,235,0.22)");
  b.vline(3, -16, 5, "rgba(255,255,255,0.6)");
  b.vline(13, -18, 6, "rgba(90,130,160,0.5)");
  b.rect(2, -20, 12, 2, MAT.acero.lt);
  b.hline(4, 11, -21, MAT.acero.hi);
  return cerrar(s, 16);
}

/** Mampara de energía: base baja y campo translúcido. */
export function mampara(variante: string | undefined): BufFurniture {
  const s = floorSheet(1, 1, 22, 2);
  const b = s.buf;
  if (variante === "v") {
    ["#8f9bad", "#f3f6f9", "#e3e8ee", "#a9e9ee", "rgba(111,242,226,0.75)", "#d5dce4", "#b9c3cf", "#8390a3"].forEach((c, i) => {
      b.vline(4 + i, -16, 15, c);
    });
    underRect(b, 12, -16, 2, 32, "rgba(30,34,52,0.12)");
    return { base: s };
  }
  if (variante === "end") {
    bloque(b, 4, 3, 8, 4, 9, MAT.blanco);
    b.rect(6, -18, 4, 22, MAT.acero.base);
    b.vline(6, -18, 3, MAT.acero.hi);
    b.vline(9, -18, 3, MAT.acero.dd);
    b.rect(7, -16, 2, 3, LUZ.cian);
    return cerrar(s, 16);
  }
  // El campo se dibuja después del contorno para no recibir borde por dentro.
  b.rect(0, -14, 16, 20, "#000000");
  b.rect(0, -17, 16, 3, MAT.acero.lt);
  bloque(b, 0, 6, 16, 3, 7, MAT.blanco);
  tira(b, 0, 15, 12, LUZ.cian);
  b.outline();
  b.clearRect(0, -14, 16, 20);
  b.rect(0, -14, 16, 20, "rgba(140,226,232,0.3)");
  for (let y = -13; y < 6; y += 4) b.hline(0, 15, y, "rgba(255,255,255,0.22)");
  b.hline(0, 15, 5, "rgba(111,242,226,0.6)");
  sinCostura(b);
  contact(b, 0, 14, 16, 3, 0.16);
  return { base: s };
}

/** Mesa de reunión con proyector holográfico. */
export function mesaReunion(semilla: number): BufFurniture {
  const s = floorSheet(3, 2, 10);
  const b = s.buf;
  for (const x of [4, 40]) {
    b.rect(x, 21, 4, 10, MAT.grafito.base);
    b.vline(x, 21, 30, MAT.grafito.hi);
  }
  topFace(b, 0, -4, 48, 24, MAT.blanco);
  b.rect(0, 20, 48, 2, MAT.blanco.dd);
  tornillos(b, 2, -2, 44, 20, MAT.blanco);
  b.ellipse(24, 8, 13, 7, MAT.grafito.base);
  b.ellipse(24, 7.5, 11, 5.5, VIDRIO);
  b.ellipse(24, 7.5, 7, 3.4, "#1f4f63");
  // Holograma: un planeta o un gráfico.
  if (semilla % 2 === 0) {
    b.ellipse(24, 3, 4, 4, "#3fb7c4");
    b.ellipse(23, 2, 2, 2, LUZ.cian);
    b.hline(18, 29, 4, LUZ.cian);
  } else for (const [i, h] of [4, 7, 5, 9].entries()) b.rect(18 + i * 3, 8 - h, 2, h, LUZ.cian);
  for (const [x, y] of [[4, 1], [36, 1], [4, 13], [36, 13]] as const) {
    b.rect(x, y, 8, 4, MAT.grafito.lt);
    b.hline(x + 1, x + 6, y + 1, LUZ.azul);
  }
  s.buf.outline();
  contact(b, 0, 28, 48, 5, 0.22);
  underRect(b, 6, 22, 36, 8, "rgba(30,34,52,0.16)");
  return { base: s };
}

export function taburete(): BufFurniture {
  const s = floorSheet(1, 1, 2);
  const b = s.buf;
  baseFlotante(b);
  b.ellipse(8, 6.4, 5.5, 3, MAT.azul.dk);
  b.ellipse(8, 5.6, 5.5, 2.6, MAT.azul.lt);
  b.hline(5, 7, 4, MAT.azul.hi);
  return cerrar(s, 16);
}

export function lampara(): BufFurniture {
  const s = floorSheet(1, 1, 26);
  const b = s.buf;
  b.ellipse(8, 14, 4, 1.6, MAT.grafito.base);
  b.vline(7, -15, 13, MAT.acero.lt);
  b.vline(8, -15, 13, MAT.acero.dd);
  b.rect(5, -17, 6, 2, MAT.grafito.lt);
  b.ellipse(8, -20.5, 4.5, 4, "#ffe2a0");
  b.ellipse(7, -21.5, 2.5, 2, "#fff8e0");
  s.rects = { glow: rectAt(s, 4, -24, 8, 7) };
  return cerrar(s, 16);
}

/** Depósito de refrigerante. */
export function refrigerante(): BufFurniture {
  const s = floorSheet(1, 1, 20);
  const b = s.buf;
  bloque(b, 3, -4, 10, 3, 17, MAT.blanco);
  b.rect(5, 2, 6, 5, HUECO);
  b.rect(6, 2, 1, 2, LUZ.azul);
  b.rect(9, 2, 1, 2, LUZ.rojo);
  b.hline(5, 10, 7, MAT.acero.hi);
  tira(b, 5, 10, 11, LUZ.cian);
  b.rect(4, -17, 8, 13, "rgba(80,190,225,0.85)");
  b.hline(4, 11, -12, "rgba(210,248,255,0.9)");
  b.vline(5, -15, -6, "rgba(255,255,255,0.65)");
  b.rect(4, -19, 8, 2, MAT.acero.lt);
  b.rect(4, -5, 8, 1, MAT.acero.dd);
  return cerrar(s, 16);
}
