// Iconos de estado sobre la cabeza (puro). Los propios de la estación; el resto reutiliza la forma de Habblaud con
// los colores de los robots (manos metálicas y arena luminosa).
import type { IconName } from "../habblaud/art/api";
import { PixelBuf, type Palette } from "../habblaud/art/core/pixbuf";
import type { BufSprite } from "../habblaud/art/core/sprite";
import { ICON_NAMES, iconTemplates, renderIcon } from "../habblaud/art/icons";

interface Icono {
  filas: readonly string[];
  pal: Palette;
}

const TINTA = "#17212f";
const PROPIOS: Partial<Readonly<Record<IconName, Icono>>> = {
  alert: { filas: ["..aaaaa..", ".aaaaaaa.", "aaaakaaaa", "aaaakaaaa", "aaaakaaaa", "aaaaaaaaa", "aaaakaaaa", ".aaaaaaa.", "..ddddd.."], pal: { a: "#ffb545", k: TINTA, d: "#d08a22" } },
  question: { filas: ["bbbbbbbbb", "bkkkkkkkb", "bkkcckkkb", "bkkkkckkb", "bkkkckkkb", "bkkkkkkkb", "bkkkckkkb", "bbbbbbbbb", "..ddddd.."], pal: { b: "#5aa9e6", k: TINTA, c: "#6ff2e2", d: "#3a77ad" } },
  // Batería baja en modo reposo.
  zzz: { filas: [".wwwwwwww.", ".wkkkkkkww", ".wrrkkkkww", ".wrrkkkkww", ".wkkkkkkww", ".wwwwwwww."], pal: { w: "#dfe7f0", k: "#33405a", r: "#f0625d" } },
  check: { filas: ["ggggggggg", "gkkkkkkkg", "gkkkkkckg", "gkkkkcckg", "gckkcckkg", "gkccckkkg", "gkkckkkkg", "ggggggggg"], pal: { g: "#45b88a", k: TINTA, c: "#8ff5b0" } },
  heart: { filas: [".rr...rr.", "rhrr.rrrr", "rrwrrrrrr", "rrrwrwrrr", ".wwwrwww.", "..rrrrd..", "...rrd...", "....d...."], pal: { r: "#ef5a7a", h: "#ffc0cc", w: "#ffffff", d: "#c23a5a" } },
  // Lata de aceite.
  coffee: { filas: [".......cc", "...cc.cc.", "..cccccc.", ".oooooo..", ".oyyyyo..", ".oyyyyo..", ".oooooo..", ".dddddd.."], pal: { c: "#b3bfce", o: "#cf8a58", y: "#ffd36b", d: "#9a5f38" } },
  idea: { filas: ["...yyy...", "..yhhyy..", ".yyhkkyy.", ".yykyyky.", ".yyykkyy.", "..yyyyy..", "...sss...", "...sSs..."], pal: { y: "#ffd84f", h: "#fff6c2", k: "#c98f14", s: "#b3bfce", S: "#7a879a" } },
  // Gota de aceite.
  sweat: { filas: ["...a...", "..aha..", "..aha..", ".aahaa.", ".aaaaa.", ".aaaad.", "..add.."], pal: { a: "#4fb9d8", h: "#d8f7ff", d: "#2f86a5" } },
  chat: { filas: [".ccccccc.", "ckkkkkkkc", "ckakakakc", "ckkkkkkkc", ".ccccccc.", "..cc.....", "..c......"], pal: { c: "#dfe7f0", k: TINTA, a: "#6ff2e2" } },
  box: { filas: ["aaaaaaaaa", "abbbkbbba", "abbbkbbba", "akkkkkkka", "abbbkbbba", "abbbkbbba", "ddddddddd"], pal: { a: "#8fb4d8", b: "#5a87b8", k: "#ffd36b", d: "#3d638c" } },
  lightning: { filas: ["....yyy", "...yyy.", "..yyy..", ".yyyyyy", "...yyy.", "..yyy..", ".yy....", ".y....."], pal: { y: "#6ff2e2" } },
};

const METAL: Palette = { L: "#e3eaf2", s: "#b9c5d3", S: "#8794a8", k: "#6d7a90", T: "#a6b4c5", d: "#8794a8" };
const ARENA: Palette = { s: "#6ff2e2", S: "#36b3a8", t: "#c5d0dd", c: "#96a4b8", C: "#66748a" };
const RECOLOREADOS: Partial<Readonly<Record<IconName, Palette>>> = {
  hand_rock: METAL, hand_paper: METAL, hand_scissors: METAL, wave: METAL, hourglass: ARENA, hourglass_flip: ARENA,
};

export const ICONOS: readonly IconName[] = ICON_NAMES;

export function dibujarIcono(name: IconName): BufSprite {
  const pal = RECOLOREADOS[name];
  const icono = PROPIOS[name] ?? (pal === undefined ? undefined : { filas: iconTemplates()[name].rows, pal: { ...iconTemplates()[name].pal, ...pal } });
  if (icono === undefined) return renderIcon(name);
  const w = Math.max(...icono.filas.map((f) => f.length)) + 2;
  const h = icono.filas.length + 2;
  const b = new PixelBuf(w, h);
  b.stamp(icono.filas, 1, 1, icono.pal);
  b.outline();
  return { buf: b, ax: Math.floor(w / 2), ay: h };
}
