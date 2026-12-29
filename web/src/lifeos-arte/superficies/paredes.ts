// Paredes de la estación (puro): paneles modulares con una línea de luz sobre el rodapié. Mismas medidas que Habblaud.
import { TILE, type WallStyle } from "../../habblaud/art/api";
import { mix, shade } from "../../habblaud/art/core/color";
import { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { BASEBOARD_H, WALL_CAP_H, WALL_FACE_H } from "../../habblaud/art/surfaces/walls";

const Z = TILE - 1;

export function colorTapa(style: WallStyle): string {
  return mix(style.exterior === true ? "#4b5668" : "#39445a", style.base, 0.1);
}

function tapa(b: PixelBuf, style: WallStyle, alto: number): void {
  const c = colorTapa(style);
  b.rect(0, 0, TILE, alto, c);
  b.hline(0, Z, 0, shade(c, 0.1));
  b.hline(0, Z, alto - 1, shade(c, -0.06));
}

/** El dibujo de la cara según el patrón: `y0` a `y1`, columna par o impar. */
function patron(b: PixelBuf, style: WallStyle, y0: number, y1: number, impar: boolean): void {
  const { base } = style;
  const junta = shade(base, -0.09);
  const luz = shade(base, 0.05);
  switch (style.pattern) {
    case "stripes":
      for (const x of [3, 11]) {
        b.vline(x, y0, y1, junta);
        b.vline(x + 1, y0, y1, luz);
      }
      return;
    case "tiles":
      for (let y = y0 + 5; y <= y1; y += 6) b.hline(0, Z, y, junta);
      for (const x of [7, 15]) b.vline(x, y0, y1, junta);
      return;
    case "wood_panel": {
      // Zócalo técnico: media pared en un tono más fuerte con ranuras.
      const c = mix(style.trim ?? shade(base, -0.16), base, 0.55);
      b.rect(0, y0 + 12, TILE, y1 - y0 - 11, c);
      b.hline(0, Z, y0 + 12, shade(c, 0.1));
      for (let x = 2; x < TILE; x += 4) b.vline(x, y0 + 15, y1 - 2, shade(c, -0.08));
      return;
    }
    case "brick":
      for (let i = 0; i * 8 <= y1 - y0; i++) {
        const y = y0 + i * 8;
        b.hline(0, Z, y, junta);
        b.hline(0, Z, y + 1, luz);
        if ((i % 2 === 1) === impar) b.vline(7, y + 1, Math.min(y1, y + 7), junta);
      }
      return;
    case "marble":
      b.rect(0, y0, TILE, y1 - y0 + 1, "#c3d3dc");
      for (let y = y0 + 3; y <= y1; y += 5) b.hline(0, Z, y, "#aebfca");
      if (impar) b.vline(Z, y0, y1, "#9fb1bd");
      return;
    default:
      if (!impar) return;
      b.vline(Z, y0, y1, junta);
      for (const y of [y0 + 3, y1 - 3]) b.set(Z - 2, y, shade(base, -0.14));
  }
}

function campoDeVidrio(b: PixelBuf, y0: number, y1: number): void {
  b.rect(0, y0, TILE, y1 - y0 + 1, "rgba(150,226,234,0.34)");
  b.vline(0, y0, y1, "rgba(200,212,224,0.95)");
  for (let y = y0 + 2; y <= y1; y += 5) b.hline(1, Z, y, "rgba(255,255,255,0.3)");
}

export function caraDePared(style: WallStyle, col: number): PixelBuf {
  const b = new PixelBuf(TILE, WALL_FACE_H);
  const y0 = WALL_CAP_H;
  const y1 = WALL_FACE_H - BASEBOARD_H - 1;
  if (style.pattern === "glass") campoDeVidrio(b, y0, y1);
  else {
    for (let y = y0; y <= y1; y++) b.hline(0, Z, y, shade(style.base, 0.02 - ((y - y0) / (y1 - y0)) * 0.04));
    patron(b, style, y0, y1, (col & 1) === 1);
    b.hline(0, Z, y0, shade(style.base, -0.08));
  }
  tapa(b, style, WALL_CAP_H);
  const trim = style.trim ?? shade(style.base, -0.16);
  b.rect(0, y1 + 1, TILE, BASEBOARD_H, shade(trim, -0.12));
  b.hline(0, Z, y1 + 1, shade(trim, 0.14));
  return b;
}

export function muroSur(style: WallStyle, col: number): PixelBuf {
  const b = new PixelBuf(TILE, TILE);
  const cara = shade(style.base, -0.05);
  tapa(b, style, 6);
  b.rect(0, 6, TILE, 10, cara);
  b.hline(0, Z, 6, shade(cara, -0.08));
  if ((col & 1) === 1) b.vline(Z, 7, 13, shade(cara, -0.08));
  const trim = style.trim ?? shade(style.base, -0.16);
  b.hline(0, Z, 14, shade(trim, 0.14));
  b.hline(0, Z, 15, shade(trim, -0.12));
  return b;
}
