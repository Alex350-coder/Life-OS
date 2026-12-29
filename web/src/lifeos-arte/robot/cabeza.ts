// Cabeza del robot: carcasa, pantalla con la expresión y antena. Mismo sitio que la cabeza de Habblaud (14 px de
// ancho desde x = 5, filas 4 a 13), para que encajen las manos, los objetos y los disfraces.
import { ramp, shade, type Ramp } from "../../habblaud/art/core/color";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import type { Dc, Rig } from "../../habblaud/art/character/render";

const X0 = 5;
const Y0 = 3;
const PANTALLA = "#17212f";
const REFLEJO = "#2b3d55";
const AMBAR = "#ffb545";
const JUNTA = "#4a5468";

interface Cabeza {
  b: PixelBuf;
  r: Rig;
  x: number;
  y: number;
  m: Ramp;
  metal: Ramp;
  luz: string;
}

/** Recorta las esquinas de la carcasa: cuántos píxeles quita cada fila, desde arriba o desde abajo. */
const ESQUINAS: Readonly<Record<string, { arriba: readonly number[]; abajo: readonly number[] }>> = {
  buzz: { arriba: [1], abajo: [1] },
  bob: { arriba: [4, 2, 1], abajo: [1] },
  short: { arriba: [2, 1], abajo: [2, 1] },
  bald: { arriba: [0], abajo: [3, 1] },
};

function recorte(estilo: string, fila: number, alto: number): number {
  const e = ESQUINAS[estilo] ?? { arriba: [1], abajo: [1] };
  return Math.max(e.arriba[fila] ?? 0, e.abajo[alto - 1 - fila] ?? 0);
}

function carcasa(c: Cabeza, estilo: string, x0: number, ancho: number): void {
  const alto = 10;
  for (let fila = 0; fila < alto; fila++) {
    const quita = recorte(estilo, fila, alto);
    const a = x0 + quita;
    const z = x0 + ancho - 1 - quita;
    const y = c.y + 4 + fila;
    c.b.hline(a, z, y, fila === 0 ? c.m.hi : fila === alto - 1 ? c.m.dk : c.m.base);
    if (fila > 0 && fila < alto - 1) {
      c.b.set(a, y, c.m.lt);
      c.b.set(z, y, c.m.dk);
    }
    if (fila === 1) c.b.hline(a + 1, z - 1, y, c.m.lt);
  }
}

/** Un ojo de LED de 2 px de ancho según la expresión. */
function ojo(c: Cabeza, x: number, y: number, color: string): void {
  switch (c.r.eyes) {
    case "closed":
      c.b.hline(x, x + 1, y + 2, shade(color, -0.22));
      return;
    case "half":
      c.b.rect(x, y + 1, 2, 1, shade(color, -0.12));
      return;
    case "happy":
      c.b.hline(x, x + 1, y, color);
      c.b.set(x - 1, y + 1, color);
      c.b.set(x + 2, y + 1, color);
      return;
    case "open":
      c.b.rect(x, y, 2, 3, color);
      c.b.set(x, y, "#ffffff");
  }
}

function boca(c: Cabeza, x: number, y: number, ancho: number, color: string): void {
  switch (c.r.mouth) {
    case "wide":
      c.b.rect(x - 1, y - 1, ancho + 2, 2, color);
      return;
    case "open":
      c.b.rect(x, y - 1, ancho, 2, color);
      return;
    case "frown":
      c.b.hline(x, x + ancho - 1, y - 1, color);
      c.b.set(x - 1, y, color);
      c.b.set(x + ancho, y, color);
      return;
    case "none":
      c.b.hline(x, x + ancho - 1, y, shade(color, -0.3));
  }
}

function antena(c: Cabeza, tipo: string): void {
  const { b, y, r } = c;
  const x = r.view === "side" ? c.x + 1 : c.x;
  const bola = (cx: number) => {
    b.vline(cx, y + 2, y + 3, c.metal.dk);
    b.rect(cx - 1, y, 2, 2, c.luz);
    b.set(cx - 1, y, shade(c.luz, 0.15));
  };
  if (tipo === "bow") {
    bola(x + 4);
    bola(x + 10);
  } else if (tipo === "headphones") {
    // Aletas laterales, más altas que la cabeza.
    for (const cx of r.view === "side" ? [x + 7] : [x, x + 12]) {
      b.rect(cx, y + 2, 2, 3, c.metal.base);
      b.hline(cx, cx + 1, y + 2, c.luz);
    }
  } else if (tipo === "cap") {
    // Parabólica inclinada.
    b.vline(x + 7, y + 2, y + 3, c.metal.dk);
    b.hline(x + 5, x + 9, y + 1, c.metal.lt);
    b.hline(x + 6, x + 8, y + 2, c.metal.base);
    b.set(x + 7, y, c.luz);
  } else bola(x + 7);
}

function frente(c: Cabeza, atento: boolean): void {
  const { b, x, y, metal } = c;
  for (const lado of [x - 1, x + 14]) {
    b.vline(lado, y + 7, y + 10, metal.dk);
    b.set(lado, y + 7, metal.lt);
  }
  b.rect(x + 2, y + 6, 10, 6, PANTALLA);
  b.set(x + 2, y + 6, c.m.dk);
  b.set(x + 11, y + 6, c.m.dk);
  b.hline(x + 3, x + 5, y + 6, REFLEJO);
  const color = atento ? AMBAR : c.luz;
  ojo(c, x + 3, y + 7, color);
  ojo(c, x + 9, y + 7, color);
  boca(c, x + 6, y + 10, 2, color);
}

function perfil(c: Cabeza, atento: boolean): void {
  const { b, x, y, metal } = c;
  b.rect(x + 1, y + 6, 6, 6, PANTALLA);
  b.hline(x + 2, x + 3, y + 6, REFLEJO);
  const color = atento ? AMBAR : c.luz;
  ojo(c, x + 2, y + 7, color);
  boca(c, x + 2, y + 10, 2, color);
  // Disco de la oreja.
  b.rect(x + 8, y + 7, 3, 4, metal.base);
  b.hline(x + 8, x + 10, y + 7, metal.lt);
  b.hline(x + 8, x + 10, y + 10, metal.dk);
  b.set(x + 9, y + 8, c.luz);
}

function espalda(c: Cabeza): void {
  const { b, x, y, m, metal } = c;
  for (const lado of [x - 1, x + 14]) b.vline(lado, y + 7, y + 10, metal.dk);
  for (const fila of [7, 9]) {
    b.hline(x + 4, x + 9, y + fila, m.dd);
    b.hline(x + 4, x + 9, y + fila + 1, m.lt);
  }
  b.rect(x + 6, y + 11, 2, 1, JUNTA);
}

export function dibujarCabeza(dc: Dc, atento: boolean, conAntena: boolean): void {
  const { a, r } = dc;
  const c: Cabeza = {
    b: dc.b,
    r,
    x: X0 + r.lean,
    y: Y0 + r.ub + r.hd,
    m: ramp(a.top, 0.08),
    metal: ramp(a.skin, 0.09),
    luz: a.eyes,
  };
  if (conAntena) antena({ ...c, luz: a.hair }, a.accessory);
  if (r.view === "side") {
    carcasa(c, a.hairStyle, c.x + 1, 12);
    perfil(c, atento);
    return;
  }
  carcasa(c, a.hairStyle, c.x, 14);
  if (r.view === "down") frente(c, atento);
  else espalda(c);
}
