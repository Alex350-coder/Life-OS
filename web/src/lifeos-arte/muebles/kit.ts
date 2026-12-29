// Materiales y piezas comunes de los muebles de la estación (puro). Mismas reglas que Habblaud: luz de arriba a la
// izquierda, tapa clara, frente más oscuro, contorno de 1 px y sombra de contacto.
import { ramp, shade, type Ramp } from "../../habblaud/art/core/color";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import type { BufFurniture, BufSprite } from "../../habblaud/art/core/sprite";
import { contact, frontFace, topFace } from "../../habblaud/art/furniture/kit";

export const MAT = {
  blanco: ramp("#e6ebf1", 0.05),
  acero: ramp("#b3bfce", 0.06),
  grafito: ramp("#4c576d", 0.07),
  azul: ramp("#4d7fc4", 0.07),
  turquesa: ramp("#36b3a8", 0.07),
  cobre: ramp("#cf8a58", 0.07),
  arena: ramp("#dcc3a0", 0.055),
  hoja: ramp("#55b06a", 0.08),
} as const;

export const LUZ = { cian: "#6ff2e2", azul: "#7cc8ff", ambar: "#ffb545", verde: "#7be08a", rojo: "#f0625d" } as const;
export const VIDRIO = "#17212f";
export const HUECO = "#2a3346";

/** Bloque 3/4: tapa de `tapa` px y frente de `frente` px desde (x, y). */
export function bloque(b: PixelBuf, x: number, y: number, w: number, tapa: number, frente: number, m: Ramp): void {
  topFace(b, x, y, w, tapa, m);
  frontFace(b, x, y + tapa, w, frente, m);
  b.vline(x, y + tapa, y + tapa + frente - 1, m.lt);
}

/** Tira de luz con el centro más brillante. */
export function tira(b: PixelBuf, x0: number, x1: number, y: number, color: string): void {
  b.hline(x0, x1, y, shade(color, -0.12));
  b.hline(x0 + 1, x1 - 1, y, color);
}

export function tornillos(b: PixelBuf, x: number, y: number, w: number, h: number, m: Ramp): void {
  for (const [px, py] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]] as const) b.set(px, py, m.dd);
}

/** Pantalla empotrada: marco oscuro y vidrio con reflejo. */
export function pantalla(b: PixelBuf, x: number, y: number, w: number, h: number): void {
  b.rect(x, y, w, h, VIDRIO);
  b.hline(x + 1, x + Math.max(1, Math.floor(w / 3)), y, "#33475f");
}

/** Quita el contorno lateral para que los módulos contiguos encajen sin costura. */
export function sinCostura(b: PixelBuf, w = 16): void {
  for (let y = -b.oy; y < b.h - b.oy; y++) {
    b.clear(-1, y);
    b.clear(w, y);
  }
}

/** Cierra un mueble de suelo: contorno y sombra de contacto bajo la base `alto` px. */
export function cerrar(s: BufSprite, ancho: number, alto = 16, alpha = 0.22): BufFurniture {
  s.buf.outline();
  contact(s.buf, 0, alto - 3, ancho, 4, alpha);
  return { base: s };
}

/** Planta hidropónica: tallos con hojas redondas dentro de un volumen dado. */
export function brote(b: PixelBuf, cx: number, base: number, alto: number, m: Ramp = MAT.hoja): void {
  b.vline(cx, base - alto, base, m.dd);
  for (let i = 0; i < alto; i += 3) {
    const y = base - i - 1;
    const lado = (i / 3) % 2 === 0 ? -1 : 1;
    const x = lado < 0 ? cx - 3 : cx + 1;
    b.rect(x, y - 1, 3, 2, m.base);
    b.hline(x, x + 1, y - 1, m.hi);
    b.set(x + 2, y, m.dk);
  }
  b.rect(cx - 1, base - alto - 1, 3, 2, m.lt);
}
