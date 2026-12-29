// Tronco, piernas y brazos del robot. Los brazos siguen los puntos del esqueleto de Habblaud (`Rig`).
import type { Arm, Dc } from "../../habblaud/art/character/render";
import { mix, ramp, shade } from "../../habblaud/art/core/color";

const JUNTA = "#3b4458";

export function dibujarTronco(dc: Dc): void {
  const { b, a, r } = dc;
  const m = ramp(a.top, 0.08);
  const y = r.ub;
  const lado = r.view === "side";
  const x = (lado ? 9 : 7) + r.lean;
  const ancho = lado ? 6 : 10;
  b.rect(x + (lado ? 1 : 3), 17 + y, 4, 1, JUNTA);
  b.rect(x, 18 + y, ancho, 6, m.base);
  b.hline(x, x + ancho - 1, 18 + y, m.lt);
  b.vline(x, 19 + y, 22 + y, m.lt);
  b.vline(x + ancho - 1, 19 + y, 23 + y, m.dk);
  b.hline(x, x + ancho - 1, 23 + y, m.dk);
  if (r.view === "up") mochila(dc, x, y);
  else if (lado) {
    b.rect(x + 5, 19 + y, 2, 4, JUNTA);
    b.set(x + 6, 20 + y, a.hair);
    b.vline(x + 1, 20 + y, 21 + y, a.topAccent);
  } else pecho(dc, x, y);
  if (a.lanyard !== null && r.view === "down") {
    b.rect(x + 1, 19 + y, 2, 2, a.lanyard);
    b.set(x + 1, 19 + y, shade(a.lanyard, 0.15));
  }
}

/** Batería en la espalda, con su indicador de carga. */
function mochila({ b, a }: Dc, x: number, y: number): void {
  b.rect(x + 2, 19 + y, 6, 4, JUNTA);
  b.hline(x + 2, x + 7, 19 + y, "#566178");
  b.hline(x + 3, x + 5, 21 + y, a.hair);
  b.set(x + 6, 21 + y, shade(a.hair, -0.3));
}

function pecho({ b, a }: Dc, x: number, y: number): void {
  const claro = shade(a.topAccent, 0.12);
  switch (a.topStyle) {
    case "polo":
      // Pantalla con barras.
      b.rect(x + 3, 19 + y, 5, 4, "#17212f");
      b.vline(x + 4, 21 + y, 21 + y, a.eyes);
      b.vline(x + 5, 20 + y, 21 + y, a.eyes);
      b.set(x + 6, 21 + y, a.topAccent);
      return;
    case "jacket":
      // Rejilla de ventilación.
      for (const fila of [20, 22]) b.hline(x + 2, x + 7, fila + y, JUNTA);
      b.hline(x + 2, x + 7, 21 + y, a.topAccent);
      return;
    case "hoodie":
      // Franja y botones.
      b.rect(x + 1, 21 + y, 8, 2, a.topAccent);
      b.hline(x + 1, x + 8, 21 + y, claro);
      b.set(x + 3, 19 + y, a.eyes);
      b.set(x + 5, 19 + y, "#ffb545");
      return;
    default:
      // Núcleo redondo encendido.
      b.rect(x + 3, 20 + y, 4, 2, a.topAccent);
      b.hline(x + 4, x + 5, 19 + y, a.topAccent);
      b.hline(x + 4, x + 5, 22 + y, a.topAccent);
      b.rect(x + 4, 20 + y, 2, 2, a.eyes);
      b.set(x + 4, 20 + y, "#ffffff");
  }
}

function pie({ b, a }: Dc, x: number, y: number, ancho: number, oscuro: boolean): void {
  const m = ramp(oscuro ? shade(a.top, -0.12) : a.top, 0.08);
  b.hline(x, x + ancho - 1, y, m.base);
  b.set(x, y, m.lt);
  b.hline(x, x + ancho - 1, y + 1, m.dd);
}

/** Pierna: tubo metálico con la rodilla marcada, de `y0` a `y1`. */
function tubo({ b, a }: Dc, x0: number, x1: number, y0: number, y1: number, oscuro: boolean): void {
  const m = ramp(oscuro ? shade(a.skin, -0.18) : shade(a.skin, -0.06), 0.09);
  for (let y = y0; y <= y1; y++) {
    const x = Math.round(x0 + ((x1 - x0) * (y - y0)) / Math.max(1, y1 - y0));
    const rodilla = y === y0 + 1;
    b.set(x, y, rodilla ? JUNTA : m.lt);
    b.set(x + 1, y, rodilla ? JUNTA : m.dk);
  }
}

function piernasSentado(dc: Dc): void {
  const { b, a, r } = dc;
  const y = 24 + r.ub;
  const m = ramp(shade(a.skin, -0.06), 0.09);
  if (r.view === "up") {
    b.rect(8, y, 8, 2, JUNTA);
    return;
  }
  const puntera = shade(a.top, -0.04);
  if (r.view === "side") {
    b.rect(7, y - 1, 7, 2, m.base);
    b.hline(7, 13, y - 1, m.lt);
    b.rect(7, y + 1, 2, 29 - y, m.dk);
    b.rect(5, r.toeTap ? 29 : 30, r.toeTap ? 2 : 4, 1, puntera);
    if (r.toeTap) b.rect(7, 30, 2, 1, puntera);
    return;
  }
  for (const x of [8, 13]) {
    b.rect(x, y, 3, 2, m.lt);
    b.hline(x, x + 2, y + 1, m.base);
    b.hline(x, x + 2, y + 2, JUNTA);
  }
  b.rect(11, y, 2, 1, JUNTA);
  b.rect(8, 30, 3, 1, puntera);
  b.rect(13, r.toeTap ? 29 : 30, 3, 1, puntera);
  if (r.toeTap) b.set(14, 30, shade(puntera, -0.2));
}

export function dibujarPiernas(dc: Dc): void {
  const { b, r } = dc;
  if (r.seated) {
    piernasSentado(dc);
    return;
  }
  const y = 24 + r.ub;
  if (r.view === "side") {
    b.rect(9, y, 5, 1, JUNTA);
    for (const [pierna, oscuro] of [[r.legA, true], [r.legB, false]] as const) {
      const base = 28 + pierna.dy;
      tubo(dc, 11, 11 + pierna.dx, y + 1, base, oscuro);
      pie(dc, 9 + pierna.dx, base + 1, 5, oscuro);
    }
    return;
  }
  b.rect(8, y, 8, 1, JUNTA);
  const [izq, der] = r.view === "up" ? [r.legB, r.legA] : [r.legA, r.legB];
  for (const [x, pierna] of [[7, izq], [13, der]] as const) {
    const base = 28 + pierna.dy;
    tubo(dc, x + 1, x + 1, y + 1, base, false);
    pie(dc, x, base + 1, 4, false);
  }
}

function camino(brazo: Arm): [number, number][] {
  const pts: [number, number][] = [];
  brazo.pts.forEach(([x1, y1], i) => {
    const antes = brazo.pts[i - 1];
    if (antes === undefined) {
      pts.push([x1, y1]);
      return;
    }
    const [x0, y0] = antes;
    const pasos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 1; s <= pasos; s++) pts.push([Math.round(x0 + ((x1 - x0) * s) / pasos), Math.round(y0 + ((y1 - y0) * s) / pasos)]);
  });
  return pts;
}

/** Brazo de 2 px: hombro de la carcasa, tubo metálico y pinza. `fondo` = brazo lejano de perfil. */
export function dibujarBrazo(dc: Dc, brazo: Arm, fondo = false): void {
  const { b, a, r } = dc;
  const oscuro = fondo ? -0.12 : 0;
  const hombro = ramp(shade(a.top, oscuro - 0.05), 0.08);
  const tubos = ramp(shade(a.skin, oscuro - 0.08), 0.09);
  const mano = ramp(shade(a.skin, oscuro), 0.09);
  const pts = camino(brazo);
  pts.forEach(([px, py], i) => {
    const x = px + r.lean;
    const y = py + r.ub;
    const m = i < 2 ? hombro : i === pts.length - 1 ? mano : tubos;
    b.vline(x, y, y + 1, m.lt);
    b.vline(x + 1, y, y + 1, m.dk);
  });
  const fin = pts.at(-1);
  if (fin === undefined) return;
  // Muñeca marcada bajo la pinza.
  b.hline(fin[0] + r.lean, fin[0] + 1 + r.lean, fin[1] + r.ub, mano.hi);
  b.set(fin[0] + 1 + r.lean, fin[1] + 1 + r.ub, mix(mano.dd, JUNTA, 0.5));
}

/** Brazos cruzados delante del pecho; `dedos` levanta la pinza de arriba. */
export function dibujarBrazosCruzados(dc: Dc, dedos: boolean): void {
  const { b, a, r } = dc;
  const y = r.ub;
  const m = ramp(shade(a.skin, -0.05), 0.09);
  const hombro = ramp(a.top, 0.08);
  for (const x of [6, 16]) b.rect(x, 18 + y, 2, 3, x === 6 ? hombro.lt : hombro.dk);
  b.hline(8, 16, 21 + y, m.dd);
  b.hline(7, 17, 19 + y, m.hi);
  b.hline(7, 17, 20 + y, m.base);
  b.rect(5, (dedos ? 18 : 19) + y, 2, 2, m.hi);
  b.set(12, 20 + y, JUNTA);
}
