// Origen: Habblaud (MIT), commit faa1a, client/src/art/index.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Módulo de arte (pixel art procedural) do Habblaud — implementação do contrato ArtModule (./api.ts).
//
// Tudo é desenhado em código: a geração acontece em PixelBuf (puro, testável em Node) e só no fim
// vira canvas, uma única vez por combinação de parâmetros (cache). As funções draw* chamadas a cada
// quadro (telas, quadro, janela, relógio, pisos, paredes) só fazem fillRect/drawImage de tiles prontos.
import { TILE, type Doorway, type Pose, type Sprite } from './api';
import { POSE_DURATION, POSE_FRAMES } from './character/render';
import { PixelBuf } from './core/pixbuf';
import type { BufSprite } from './core/sprite';


// ------------------------------------------------------------------ canvas e cache

export function toCanvas(buf: PixelBuf): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, buf.w);
  c.height = Math.max(1, buf.h);
  const ctx = c.getContext('2d');
  if (ctx && buf.w > 0 && buf.h > 0) ctx.putImageData(new ImageData(buf.data, buf.w, buf.h), 0, 0);
  return c;
}

export function toSprite(s: BufSprite): Sprite {
  return { canvas: toCanvas(s.buf), ax: s.ax, ay: s.ay, rects: s.rects };
}

/** Cache com limite simples (descarta tudo ao estourar — evita crescer sem fim em sessões longas). */
export class Cache<T> {
  private map = new Map<string, T>();
  constructor(private readonly limit: number) {}
  get(key: string, make: () => T): T {
    let v = this.map.get(key);
    if (v === undefined) {
      if (this.map.size >= this.limit) this.map.clear();
      v = make();
      this.map.set(key, v);
    }
    return v;
  }
}

// ------------------------------------------------------------------ personagens

export function poseFrameCount(pose: Pose): number {
  return POSE_FRAMES[pose] ?? 1;
}

export function poseFrameDuration(pose: Pose): number {
  return POSE_DURATION[pose] ?? 500;
}


// ------------------------------------------------------------------ móveis e ícones

// ------------------------------------------------------------------ pisos, tapetes e paredes

/** Trechos [x0, x1) da parede que não estão em passagens. */
export function solidSegments(x: number, w: number, doorways: readonly Doorway[] | undefined): [number, number][] {
  let segs: [number, number][] = [[x, x + w]];
  for (const d of doorways ?? []) {
    const next: [number, number][] = [];
    for (const [a, b] of segs) {
      const da = d.x;
      const db = d.x + d.w;
      if (db <= a || da >= b) {
        next.push([a, b]);
        continue;
      }
      if (da > a) next.push([a, da]);
      if (db < b) next.push([db, b]);
    }
    segs = next;
  }
  return segs;
}

export function drawTiled(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  h: number,
  tileFor: (tx: number) => HTMLCanvasElement,
): void {
  for (let tx = Math.floor(x0 / TILE); tx * TILE < x1; tx++) {
    const px = tx * TILE;
    const sx = Math.max(0, x0 - px);
    const ex = Math.min(TILE, x1 - px);
    if (ex <= sx) continue;
    ctx.drawImage(tileFor(tx), sx, 0, ex - sx, h, px + sx, y, ex - sx, h);
  }
}

// ------------------------------------------------------------------ telas e afins (por quadro)
// drawScreen, drawBoard, drawWindowView e drawClock vêm de ./dynamic (reexportados acima).

