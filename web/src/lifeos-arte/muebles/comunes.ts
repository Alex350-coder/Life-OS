// Zona de recarga (copa), descanso, mantenimiento (baños) y recepción.
import { floorSheet, rectAt, type BufFurniture } from "../../habblaud/art/core/sprite";
import { ramp, type Ramp } from "../../habblaud/art/core/color";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { contact, topFace, underRect } from "../../habblaud/art/furniture/kit";
import { bloque, brote, cerrar, HUECO, LUZ, MAT, pantalla, sinCostura, tira } from "./kit";

function encimera(b: PixelBuf, cajones: boolean): void {
  b.rect(0, 4, 16, 10, MAT.azul.lt);
  b.hline(0, 15, 4, MAT.azul.dk);
  if (cajones) {
    b.hline(0, 15, 9, MAT.azul.dk);
    for (const y of [6, 11]) b.hline(6, 9, y, MAT.acero.hi);
  } else {
    b.vline(8, 5, 13, MAT.azul.dk);
    b.vline(6, 7, 10, MAT.acero.hi);
    b.vline(10, 7, 10, MAT.acero.hi);
  }
  b.rect(0, 14, 16, 2, MAT.grafito.dk);
  topFace(b, 0, -3, 16, 7, MAT.blanco);
}

function cerrarEncimera(s: ReturnType<typeof floorSheet>): BufFurniture {
  s.buf.outline();
  sinCostura(s.buf);
  contact(s.buf, 0, 14, 16, 3, 0.2);
  return { base: s };
}

export function modulo(variante: string | undefined): BufFurniture {
  const s = floorSheet(1, 1, 6);
  encimera(s.buf, variante === "drawers");
  return cerrarEncimera(s);
}

export function moduloLavado(): BufFurniture {
  const s = floorSheet(1, 1, 10);
  const b = s.buf;
  encimera(b, false);
  b.rect(3, -1, 10, 4, MAT.acero.base);
  b.rect(4, 0, 8, 3, "#5fb8cc");
  b.hline(5, 8, 1, "#c8f4fa");
  b.rect(7, -6, 2, 5, MAT.acero.lt);
  b.hline(7, 10, -7, MAT.acero.hi);
  b.set(10, -6, LUZ.azul);
  return cerrarEncimera(s);
}

/** Dispensador de aceite caliente; estado 1 = sirviendo. */
export function dispensador(estado: number): BufFurniture {
  const s = floorSheet(1, 1, 18);
  const b = s.buf;
  const on = estado >= 1;
  encimera(b, true);
  bloque(b, 2, -15, 12, 3, 4, MAT.cobre);
  b.rect(2, -8, 3, 8, MAT.cobre.base);
  b.rect(5, -8, 9, 7, HUECO);
  b.rect(2, -1, 12, 2, MAT.cobre.dk);
  b.set(4, -11, on ? LUZ.verde : LUZ.azul);
  b.rect(7, -11, 5, 2, on ? LUZ.ambar : "#6b4a32");
  b.rect(8, -8, 2, 2, MAT.acero.lt);
  b.rect(7, -4, 4, 3, MAT.blanco.hi);
  if (on) b.vline(8, -6, -4, "#e8a33d");
  const f = cerrarEncimera(s);
  if (on) for (const [x, y] of [[10, -17], [11, -18]] as const) b.set(x, y, "rgba(255,255,255,0.5)");
  return f;
}

export function soldador(): BufFurniture {
  const s = floorSheet(1, 1, 12);
  const b = s.buf;
  encimera(b, false);
  bloque(b, 1, -11, 14, 3, 9, MAT.acero);
  pantalla(b, 2, -7, 9, 6);
  b.hline(4, 8, -3, LUZ.ambar);
  b.set(6, -5, LUZ.ambar);
  b.set(13, -6, LUZ.verde);
  b.rect(12, -4, 2, 2, MAT.grafito.base);
  return cerrarEncimera(s);
}

/** Armario de baterías. */
export function baterias(): BufFurniture {
  const s = floorSheet(1, 1, 24);
  const b = s.buf;
  bloque(b, 0, -23, 16, 3, 36, MAT.blanco);
  b.rect(2, -18, 12, 29, HUECO);
  for (const [i, color] of [LUZ.verde, LUZ.verde, LUZ.ambar, LUZ.verde, LUZ.rojo].entries()) {
    const y = -17 + i * 6;
    b.rect(3, y, 9, 4, MAT.acero.base);
    b.hline(3, 11, y, MAT.acero.hi);
    b.rect(12, y + 1, 1, 2, MAT.acero.lt);
    b.rect(4, y + 1, color === LUZ.rojo ? 2 : color === LUZ.ambar ? 4 : 7, 2, color);
  }
  return cerrar(s, 16);
}

export function repuestos(): BufFurniture {
  const s = floorSheet(1, 1, 24);
  const b = s.buf;
  bloque(b, 0, -23, 16, 3, 36, MAT.turquesa);
  b.rect(2, -18, 9, 22, "#e4f7f5");
  const piezas = [MAT.cobre, MAT.azul, MAT.grafito, MAT.acero] as const;
  for (let fila = 0; fila < 5; fila++) {
    const y = -17 + fila * 4;
    for (let k = 0; k < 3; k++) {
      const m = piezas[(fila + k * 2) % piezas.length] ?? MAT.acero;
      b.rect(3 + k * 3, y, 2, 3, m.base);
      b.set(3 + k * 3, y, m.hi);
    }
    b.hline(2, 10, y + 3, MAT.acero.base);
  }
  b.rect(12, -16, 3, 12, MAT.grafito.dk);
  for (let i = 0; i < 4; i++) b.set(13, -14 + i * 2, i === 0 ? LUZ.cian : MAT.acero.hi);
  b.rect(2, 7, 9, 4, HUECO);
  s.rects = { glow: rectAt(s, 2, -18, 9, 22) };
  return cerrar(s, 16);
}

export function mesaRedonda(): BufFurniture {
  const s = floorSheet(1, 1, 4);
  const b = s.buf;
  b.ellipse(8, 14.4, 4, 1.5, MAT.grafito.base);
  b.rect(7, 7, 2, 7, MAT.acero.base);
  b.vline(8, 7, 13, MAT.acero.dd);
  b.ellipse(8, 5.6, 7.5, 3.6, MAT.turquesa.dk);
  b.ellipse(8, 4.8, 7.5, 3.2, MAT.blanco.lt);
  b.ellipse(8, 4.8, 3, 1.4, LUZ.cian);
  return cerrar(s, 16);
}

function patas(b: PixelBuf): void {
  for (const x of [4, 11]) b.vline(x, 9, 15, MAT.grafito.base);
}

function cojin(b: PixelBuf, m: Ramp): void {
  b.rect(3, 5, 10, 4, m.lt);
  b.hline(3, 12, 5, m.hi);
  b.hline(3, 12, 9, m.dd);
}

export function sillaMesa(variante: string | undefined): BufFurniture {
  const m = MAT.cobre;
  const s = floorSheet(1, 1, 10);
  const b = s.buf;
  patas(b);
  if (variante === "up") {
    cojin(b, m);
    const { base } = cerrar(s, 16);
    const front = floorSheet(1, 1, 10);
    front.buf.rect(3, 3, 10, 5, m.base);
    front.buf.hline(3, 12, 3, m.hi);
    front.buf.hline(5, 10, 5, m.dd);
    front.buf.outline();
    return { base, front };
  }
  if (variante === "left" || variante === "right") {
    cojin(b, m);
    const x = variante === "left" ? 11 : 3;
    b.rect(x, -6, 2, 12, m.base);
    b.vline(x, -6, 5, m.lt);
    b.hline(x, x + 1, -6, m.hi);
    return cerrar(s, 16);
  }
  b.rect(3, -6, 10, 6, m.base);
  b.hline(3, 12, -6, m.hi);
  b.hline(5, 10, -3, m.dd);
  for (const x of [4, 11]) b.vline(x, 0, 5, MAT.grafito.base);
  cojin(b, m);
  return cerrar(s, 16);
}

const SOFA = ramp("#5877b0", 0.07);
const CLARO = ramp("#7e9bd0", 0.06);

function brazoSofa(b: PixelBuf, x: number, y: number, w: number): void {
  bloque(b, x, y, w, 3, 13 - y - 2, MAT.blanco);
  b.rect(x + 1, y + 6, Math.max(1, w - 3), 2, LUZ.verde);
}

/** Respaldo visto por detrás: panel continuo que tapa el tronco de quien se sienta. */
function respaldo(ancho: 16 | 48): ReturnType<typeof floorSheet> {
  const s = floorSheet(ancho === 48 ? 3 : 1, 1, 14);
  const b = s.buf;
  const z = ancho - 1;
  b.hline(2, z - 2, 1, SOFA.hi);
  b.hline(1, z - 1, 2, SOFA.lt);
  b.rect(0, 3, ancho, 11, SOFA.dk);
  b.hline(0, z, 3, SOFA.base);
  b.vline(0, 3, 13, SOFA.base);
  b.vline(z, 3, 13, SOFA.dd);
  b.hline(0, z, 13, SOFA.dd);
  tira(b, 3, z - 3, 11, LUZ.verde);
  for (const x of [1, z - 2]) b.rect(x, 14, 2, 2, MAT.grafito.dk);
  b.outline();
  return s;
}

/** Banco de recarga: sofá con toma de energía en los brazos. */
export function sofa(variante: string | undefined, ancho: 16 | 48): BufFurniture {
  const s = floorSheet(ancho === 48 ? 3 : 1, 1, 14);
  const b = s.buf;
  const brazo = ancho === 48 ? 6 : 4;
  const [x0, w] = [brazo - 1, ancho - 2 * brazo + 2];
  const plazas = ancho === 48 ? 3 : 1;
  if (variante === "up") {
    b.rect(x0, -3, w, 5, CLARO.base);
    b.hline(x0, x0 + w - 1, -2, CLARO.hi);
    brazoSofa(b, 0, -7, brazo);
    brazoSofa(b, ancho - brazo, -7, brazo);
    const { base } = cerrar(s, ancho);
    return { base, front: respaldo(ancho) };
  }
  b.rect(x0, -11, w, 13, SOFA.base);
  b.hline(x0 + 1, x0 + w - 2, -11, SOFA.hi);
  b.rect(x0, 2, w, 7, CLARO.base);
  b.hline(x0, x0 + w - 1, 2, CLARO.hi);
  b.hline(x0, x0 + w - 1, 8, CLARO.dk);
  b.rect(x0, 9, w, 5, SOFA.dk);
  tira(b, x0 + 1, x0 + w - 2, 11, LUZ.cian);
  for (let i = 1; i < plazas; i++) b.vline(x0 + Math.round((w * i) / plazas), -10, 8, SOFA.dk);
  for (let i = 0; i < plazas; i++) {
    const cx = x0 + Math.round((w * (i + 0.5)) / plazas);
    b.hline(cx - 2, cx + 1, -7, SOFA.dd);
  }
  brazoSofa(b, 0, -5, brazo);
  brazoSofa(b, ancho - brazo, -5, brazo);
  return cerrar(s, ancho);
}

export function butaca(variante: string | undefined): BufFurniture {
  if (variante !== "left" && variante !== "right") return sofa(variante, 16);
  const s = floorSheet(1, 1, 14);
  const b = s.buf;
  const x = variante === "left" ? 11 : 0;
  b.rect(1, 2, 14, 7, CLARO.base);
  b.hline(1, 14, 2, CLARO.hi);
  b.rect(1, 9, 14, 5, SOFA.dk);
  tira(b, 2, 13, 11, LUZ.cian);
  bloque(b, x, -10, 5, 2, 22, SOFA);
  return cerrar(s, 16);
}

export function mesaBaja(semilla: number): BufFurniture {
  const s = floorSheet(2, 1, 6);
  const b = s.buf;
  for (const x of [3, 27]) b.rect(x, 10, 2, 5, MAT.grafito.base);
  bloque(b, 1, 1, 30, 8, 2, MAT.grafito);
  pantalla(b, 4, 3, 13, 4);
  b.hline(6, 11, 4, LUZ.cian);
  b.hline(6, 9, 5, LUZ.azul);
  b.rect(21, 3, 6, 4, MAT.cobre.lt);
  b.hline(22, 25, 4, MAT.cobre.dd);
  if (semilla % 2 === 1) b.rect(18, 2, 2, 4, LUZ.ambar);
  return cerrar(s, 32);
}

/** Mesa de hockey de aire: mismo sitio y red que la de ping-pong. */
export function mesaJuego(): BufFurniture {
  const s = floorSheet(3, 2, 8);
  const b = s.buf;
  for (const x of [4, 41]) b.rect(x, 22, 3, 9, MAT.grafito.base);
  b.rect(0, -4, 48, 25, MAT.azul.dk);
  b.rect(2, -2, 44, 20, "#dff3f6");
  b.hline(0, 47, -4, MAT.azul.hi);
  b.rect(0, 21, 48, 2, MAT.azul.dd);
  for (let y = 0; y < 18; y += 4) for (let x = 5; x < 46; x += 5) b.set(x, y, "#a9d3da");
  b.vline(12, -2, 17, LUZ.rojo);
  b.vline(35, -2, 17, LUZ.rojo);
  for (const x of [0, 46]) b.rect(x, 4, 2, 8, HUECO);
  for (let y = -8; y <= 18; y++) b.rect(23, y, 2, 1, y % 2 === 0 ? "rgba(70,200,195,0.6)" : "rgba(220,255,252,0.55)");
  for (const y of [-9, 18]) b.rect(22, y, 4, 2, MAT.grafito.lt);
  b.outline();
  contact(b, 0, 27, 48, 5, 0.22);
  return { base: s };
}

const PUFS: Readonly<Record<string, string>> = { red: "#e0685f", blue: "#4d8fd6", yellow: "#f0b93f", green: "#4db482" };

export function puf(variante: string | undefined): BufFurniture {
  const m = ramp(PUFS[variante ?? "red"] ?? "#e0685f", 0.08);
  const s = floorSheet(1, 1, 6);
  const b = s.buf;
  b.ellipse(8, 9.5, 7.5, 5.5, m.dk);
  b.ellipse(8, 8, 7.2, 5, m.base);
  b.ellipse(7.5, 6.5, 5, 2.8, m.lt);
  b.hline(4, 6, 4, m.hi);
  tira(b, 3, 12, 12, "#ffffff");
  return cerrar(s, 16);
}

export function recreativa(): BufFurniture {
  const s = floorSheet(1, 1, 24);
  const b = s.buf;
  bloque(b, 1, -22, 14, 4, 34, MAT.azul);
  tira(b, 3, 12, -20, LUZ.ambar);
  b.rect(2, -17, 12, 9, MAT.grafito.dk);
  pantalla(b, 3, -16, 10, 7);
  b.rect(6, -14, 2, 2, LUZ.verde);
  b.rect(9, -12, 2, 1, LUZ.ambar);
  b.rect(1, -7, 14, 4, MAT.blanco.base);
  b.rect(4, -7, 2, 2, LUZ.rojo);
  for (const [x, c] of [[9, LUZ.cian], [11, LUZ.ambar], [13, LUZ.verde]] as const) b.set(x, -6, c);
  b.rect(5, 2, 6, 6, MAT.azul.dd);
  tira(b, 6, 9, 5, LUZ.cian);
  s.rects = { screen: rectAt(s, 3, -16, 10, 7) };
  return cerrar(s, 16);
}

/** Cabina de mantenimiento; estado 1 = ocupada. */
export function cabina(estado: number): BufFurniture {
  const ocupada = estado >= 1;
  const s = floorSheet(2, 2, 26, 3, 4);
  const b = s.buf;
  // Plataforma con brazo de servicio al fondo.
  b.ellipse(16, 3, 8, 4.5, MAT.acero.dk);
  b.ellipse(16, 2.4, 7, 3.6, MAT.acero.lt);
  b.ellipse(16, 2.4, 4, 2, LUZ.cian);
  b.rect(14, -10, 4, 6, MAT.grafito.base);
  b.set(16, -8, LUZ.ambar);
  for (const x of [0, 29]) {
    b.rect(x, -22, 3, 34, MAT.turquesa.base);
    b.vline(x, -22, 11, MAT.turquesa.hi);
    b.vline(x + 2, -22, 11, MAT.turquesa.dk);
  }
  b.outline();
  underRect(b, 2, 0, 28, 12, "rgba(30,34,52,0.12)");
  const front = floorSheet(2, 2, 26, 3, 4);
  const f = front.buf;
  bloque(f, 0, 9, 32, 2, 20, MAT.turquesa);
  for (const x of [1, 30]) f.rect(x, 31, 1, 1, MAT.acero.dd);
  f.rect(7, 13, 18, 16, ocupada ? MAT.blanco.base : HUECO);
  if (!ocupada) f.rect(7, 13, 5, 16, MAT.blanco.base);
  f.hline(7, 24, 12, MAT.turquesa.dd);
  if (ocupada) for (let x = 8; x < 24; x++) f.rect(x, 25, 1, 3, Math.floor(x / 2) % 2 === 0 ? LUZ.ambar : MAT.grafito.base);
  f.rect(27, 16, 2, 4, ocupada ? LUZ.rojo : LUZ.verde);
  f.outline();
  return { base: s, front };
}

export function lavamanos(): BufFurniture {
  const s = floorSheet(1, 1, 10);
  const b = s.buf;
  bloque(b, 1, 1, 14, 3, 12, MAT.blanco);
  tira(b, 4, 11, 12, LUZ.azul);
  topFace(b, 0, -3, 16, 7, MAT.acero);
  b.ellipse(8, 0.6, 5, 2.6, MAT.blanco.hi);
  b.ellipse(8, 0.9, 3.8, 1.7, "#7fd0e0");
  b.rect(7, -6, 2, 4, MAT.grafito.lt);
  b.set(8, -3, LUZ.azul);
  return cerrar(s, 16);
}

export function mostrador(): BufFurniture {
  const s = floorSheet(3, 1, 16);
  const b = s.buf;
  topFace(b, 1, -11, 46, 6, MAT.acero);
  b.rect(8, -16, 13, 8, MAT.blanco.base);
  b.hline(8, 20, -16, MAT.blanco.hi);
  b.hline(13, 15, -13, LUZ.cian);
  b.rect(38, -11, 6, 4, MAT.grafito.base);
  brote(b, 41, -11, 4);
  bloque(b, 0, -5, 48, 3, 18, MAT.blanco);
  b.rect(0, 3, 48, 5, MAT.azul.base);
  b.hline(0, 47, 3, MAT.azul.hi);
  tira(b, 2, 45, 5, LUZ.cian);
  b.rect(0, 14, 48, 2, MAT.grafito.dk);
  topFace(b, -1, -6, 50, 4, MAT.blanco);
  b.hline(-1, 48, -2, MAT.blanco.dd);
  b.rect(30, -7, 4, 2, LUZ.ambar);
  return cerrar(s, 48);
}

export function banca(): BufFurniture {
  const s = floorSheet(2, 1, 10);
  const b = s.buf;
  for (const x of [3, 27]) b.rect(x, 8, 2, 7, MAT.grafito.base);
  b.rect(1, -6, 30, 6, MAT.turquesa.base);
  b.hline(1, 30, -6, MAT.turquesa.hi);
  b.hline(1, 30, -1, MAT.turquesa.dd);
  b.rect(0, 1, 32, 6, MAT.blanco.base);
  b.hline(0, 31, 1, MAT.blanco.hi);
  b.hline(0, 31, 6, MAT.blanco.dk);
  tira(b, 1, 30, 7, LUZ.cian);
  return cerrar(s, 32);
}
