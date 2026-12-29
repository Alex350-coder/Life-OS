// Pantallas y reloj de la estación. En reposo, las pantallas muestran la cara de un robot; los modos con contenido
// (código, chat, tareas…) son los de Habblaud, porque dicen qué hace el agente.
import type { Rect, ScreenMode } from "../habblaud/art/api";
import { drawScreen } from "../habblaud/art/dynamic";

type Ctx = CanvasRenderingContext2D;
const PARPADEO_MS = 3400;
const CIERRE_MS = 160;


/** Dígitos de 3 × 5: cada número es una fila de 3 bits. */
const GLIFOS: readonly (readonly number[])[] = [
  [7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7],
];

function px(ctx: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function cara(ctx: Ctx, r: Rect, t: number, seed: number, despierta: boolean): void {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const w = Math.round(r.w);
  const h = Math.round(r.h);
  px(ctx, despierta ? "#1c3a52" : "#1b2a40", x, y, w, h);
  px(ctx, despierta ? "#2a5270" : "#25364f", x, y, w, 1);
  const color = despierta ? "#6ff2e2" : "#4a8f9c";
  const cerrada = (t + (seed % 17) * 200) % PARPADEO_MS < CIERRE_MS;
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  const alto = cerrada || !despierta ? 1 : Math.min(3, Math.max(1, h - 4));
  for (const ox of [cx - 4, cx + 2]) px(ctx, color, Math.max(x, ox), cy - Math.ceil(alto / 2), 2, alto);
  if (despierta && h >= 7) px(ctx, color, cx - 1, cy + 2, 2, 1);
}

export function dibujarPantalla(ctx: Ctx, r: Rect, mode: ScreenMode, t: number, seed: number): void {
  if (mode === "standby") cara(ctx, r, t, seed, true);
  else if (mode === "idle") cara(ctx, r, t, seed, false);
  else drawScreen(ctx, r, mode, t, seed);
}

function numero(ctx: Ctx, valor: number, x: number, y: number, color: string): void {
  [Math.floor(valor / 10), valor % 10].forEach((d, i) => {
    GLIFOS[d]?.forEach((bits, fila) => {
      for (let c = 0; c < 3; c++) if ((bits & (4 >> c)) !== 0) px(ctx, color, x + i * 4 + c, y + fila, 1, 1);
    });
  });
}

/** Reloj digital: horas arriba y minutos abajo. */
export function dibujarReloj(ctx: Ctx, r: Rect, date: Date): void {
  // Dos números de 7 × 5 con un píxel entre ellos, centrados.
  const x = Math.round(r.x) + Math.floor((r.w - 7) / 2);
  const y = Math.round(r.y) + Math.floor((r.h - 11) / 2);
  numero(ctx, date.getHours(), x, y, "#6ff2e2");
  numero(ctx, date.getMinutes(), x, y + 6, "#ffb545");
}
