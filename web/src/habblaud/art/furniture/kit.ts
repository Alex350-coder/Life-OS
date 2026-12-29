// Origen: Habblaud (MIT), commit faa1a, client/src/art/furniture/kit.ts. Ver LICENSE-habblaud.txt y ORIGEN.md.
// Kit de desenho de móveis (puro): materiais, caixas 3/4, sombras de contato e pequenos objetos.
// Convenção 3/4: topo mais claro (lt) com aresta frontal brilhante (hi), face frontal em base/dk,
// luz vindo de cima/esquerda (lado direito mais escuro).
import { mulberry32 } from '../../shared/hash';
import { type Ramp } from '../core/color';
import type { PixelBuf } from '../core/pixbuf';

export type Rng = () => number;

export function rngOf(seed: number, salt = 0): Rng {
  return mulberry32(((seed * 2654435761) ^ (salt * 40503) ^ 0x5bd1e995) >>> 0);
}

export function pick<T>(r: Rng, arr: readonly T[]): T {
  return arr[Math.floor(r() * arr.length) % arr.length];
}

/** Face de cima (tampo): base clara, aresta de trás um pouco mais escura e aresta frontal brilhante. */
export function topFace(b: PixelBuf, x: number, y: number, w: number, h: number, m: Ramp): void {
  b.rect(x, y, w, h, m.lt);
  if (h > 2) b.hline(x, x + w - 1, y, m.base);
  b.hline(x, x + w - 1, y + h - 1, m.hi);
}

/** Face frontal: base, com a última linha escura e bordas laterais sombreadas. */
export function frontFace(b: PixelBuf, x: number, y: number, w: number, h: number, m: Ramp): void {
  b.rect(x, y, w, h, m.base);
  b.hline(x, x + w - 1, y + h - 1, m.dk);
  b.vline(x + w - 1, y, y + h - 1, m.dk);
  if (h > 1) b.hline(x, x + w - 1, y, m.base);
}

/** Sombra de contato retangular arredondada, composta por baixo. */
export function contact(b: PixelBuf, x: number, y: number, w: number, h: number, alpha = 0.2): void {
  const c = `rgba(28,32,52,${alpha})`;
  const c2 = `rgba(28,32,52,${alpha * 0.55})`;
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const corner = (xx === x || xx === x + w - 1) && (yy === y || yy === y + h - 1);
      if (corner) continue;
      const edge = xx === x || xx === x + w - 1 || yy === y + h - 1;
      b.under(xx, yy, edge ? c2 : c);
    }
  }
}

/** Retângulo composto por baixo do que já existe (sombras em áreas vazadas). */
export function underRect(b: PixelBuf, x: number, y: number, w: number, h: number, c: string): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) b.under(xx, yy, c);
}

// ------------------------------------------------------------------ objetos pequenos

/** Conteúdo estático de uma tela secundária (2º monitor / notebook). */
export type StaticScreen = 'sheet' | 'ide' | 'chart';

/**
 * Tela secundária "ligada" com conteúdo fixo um pouco escurecido (~60–75% do brilho da principal):
 * planilha, editor ou painel com gráfico. Quebra o bloco escuro das ilhas de mesas sem competir
 * com a tela animada principal.
 */
export function staticScreen(b: PixelBuf, r: { x: number; y: number; w: number; h: number }, kind: StaticScreen, seed: number): void {
  const { x, y, w, h } = r;
  const rnd = rngOf(seed, 41);
  if (kind === 'sheet') {
    // Planilha: cabeçalho azul, coluna de rótulos, grade e algumas células destacadas.
    b.rect(x, y, w, h, '#b4c0d2');
    b.hline(x, x + w - 1, y, '#5f86c4');
    b.vline(x, y + 1, y + h - 1, '#9aa8bd');
    for (let yy = y + 2; yy < y + h; yy += 2) b.hline(x + 1, x + w - 1, yy, '#a2afc3');
    for (let xx = x + 4; xx < x + w; xx += 4) b.vline(xx, y + 1, y + h - 1, '#a2afc3');
    for (let k = 0; k < 3; k++) {
      const cx = x + 1 + 4 * Math.floor(rnd() * Math.max(1, Math.floor((w - 1) / 4)));
      const cy = y + 1 + 2 * Math.floor(rnd() * Math.max(1, Math.floor((h - 1) / 2)));
      b.rect(cx, cy, Math.min(3, x + w - cx), 1, pick(rnd, ['#6fa784', '#d29b58', '#7d9ad0']));
    }
    return;
  }
  if (kind === 'chart') {
    // Painel: título, barras subindo e linha de base.
    b.rect(x, y, w, h, '#22304a');
    b.hline(x + 1, x + Math.max(1, Math.floor(w / 2)), y + 1, '#6d7f9e');
    const base = y + h - 1;
    b.hline(x, x + w - 1, base, '#3d4f70');
    const cols = ['#4a86c8', '#4fae7a', '#d09a4a'];
    for (let xx = x + 1, i = 0; xx < x + w - 1; xx += 2, i++) {
      const bh = Math.max(1, Math.min(h - 3, 1 + Math.floor(rnd() * (h - 3)) + Math.floor(i / 2)));
      b.vline(xx, base - bh, base - 1, cols[i % cols.length]);
    }
    return;
  }
  // Editor escuro com linhas de código em cores dessaturadas.
  const syn = ['#a0628e', '#4f8fa6', '#a8a35f', '#4f9c68', '#8a72b0', '#b08156'];
  b.rect(x, y, w, h, '#232a3d');
  b.vline(x, y, y + h - 1, '#2c3449');
  for (let yy = y + 1; yy < y + h; yy += 2) {
    let cx = x + 2 + Math.floor(rnd() * 3);
    const tokens = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < tokens && cx < x + w - 1; k++) {
      const tw = Math.min(1 + Math.floor(rnd() * 4), x + w - 1 - cx);
      b.hline(cx, cx + tw - 1, yy, pick(rnd, syn));
      cx += tw + 1;
    }
  }
}
