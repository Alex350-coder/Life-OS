// Arte propio de Life OS (ADR-0026): robots en una estación. Cumple el contrato ArtModule de Habblaud y se activa con
// setCurrentArt. Los dibujos son puros (PixelBuf); aquí solo se convierten en lienzos y se guardan en caché.
import {
  TILE, type Appearance, type ArtModule, type CharacterFrameRequest, type FurnitureSprites, type Sprite, type WallStyle,
} from "../habblaud/art/api";
import { appearanceKey } from "../habblaud/art/character/appearance";
import { CHAR_W, isSeated } from "../habblaud/art/character/render";
import { shade } from "../habblaud/art/core/color";
import { drawBoard, drawWindowView, footballLance } from "../habblaud/art/dynamic";
import { normalizeFurniture } from "../habblaud/art/furniture/index";
import { Cache, drawTiled, poseFrameCount, poseFrameDuration, solidSegments, toCanvas, toSprite } from "../habblaud/art/index";
import { CHUNK_PX } from "../habblaud/art/surfaces/floor";
import { WALL_CAP_H, WALL_FACE_H } from "../habblaud/art/surfaces/walls";
import { partsKey } from "../habblaud/shared/appearance";
import { objetoExterior, vehiculo } from "./exterior";
import { dibujarIcono } from "./iconos";
import { dibujarMueble } from "./muebles/index";
import { dibujarPantalla, dibujarReloj } from "./pantallas";
import { aspectoDeRobot } from "./robot/aspecto";
import { dibujarRobot } from "./robot/dibujo";
import { caraDePared, colorTapa, muroSur } from "./superficies/paredes";
import { alfombra, bloqueDeSuelo } from "./superficies/suelos";
import { temaDeSala } from "./tema";

const robots = new Cache<Sprite>(30000);
const muebles = new Cache<FurnitureSprites>(4000);
const sueltos = new Cache<Sprite>(256);
const lienzos = new Cache<HTMLCanvasElement>(4000);
const claves = new WeakMap<Appearance, string>();

function claveDe(a: Appearance): string {
  const guardada = claves.get(a);
  if (guardada !== undefined) return guardada;
  const clave = appearanceKey(a);
  claves.set(a, clave);
  return clave;
}

function robot(req: CharacterFrameRequest): Sprite {
  const n = poseFrameCount(req.pose);
  const frame = ((Math.floor(req.frame) % n) + n) % n;
  const seated = isSeated(req.pose, req.seated);
  const clave = [claveDe(req.appearance), req.dir, req.pose, frame, req.held ?? "none", seated, req.costume ?? ""].join("|");
  return robots.get(clave, () => toSprite(dibujarRobot({ ...req, frame, seated })));
}

const suelo: ArtModule["drawFloor"] = (ctx, kind, x, y, w, h, o) => {
  for (let cy = Math.floor(y / CHUNK_PX); cy * CHUNK_PX < y + h; cy++) {
    for (let cx = Math.floor(x / CHUNK_PX); cx * CHUNK_PX < x + w; cx++) {
      const bloque = lienzos.get(`f|${kind}|${o.seed}|${o.tint ?? ""}|${o.tint2 ?? ""}|${cx}|${cy}`, () => toCanvas(bloqueDeSuelo(kind, cx, cy, o)));
      const [px, py] = [cx * CHUNK_PX, cy * CHUNK_PX];
      const [sx, sy] = [Math.max(0, x - px), Math.max(0, y - py)];
      const [ancho, alto] = [Math.min(CHUNK_PX, x + w - px) - sx, Math.min(CHUNK_PX, y + h - py) - sy];
      if (ancho > 0 && alto > 0) ctx.drawImage(bloque, sx, sy, ancho, alto, px + sx, py + sy, ancho, alto);
    }
  }
};

const claveEstilo = (s: WallStyle): string => `${s.base}|${s.trim ?? ""}|${s.pattern ?? ""}|${s.exterior === true}`;

const pared: ArtModule["drawWallFace"] = (ctx, x, y, w, style, opts = {}) => {
  const estilo = claveEstilo(style);
  for (const [a, b] of solidSegments(x, w, opts.doorways)) {
    drawTiled(ctx, a, b, y, WALL_FACE_H, (tx) => lienzos.get(`w|${estilo}|${tx & 1}`, () => toCanvas(caraDePared(style, tx & 1))));
    // Canto sombreado donde la pared toca una puerta.
    ctx.fillStyle = shade(style.base, -0.16);
    if (b < x + w) ctx.fillRect(b - 2, y + WALL_CAP_H, 2, WALL_FACE_H - WALL_CAP_H);
    if (a > x) ctx.fillRect(a, y + WALL_CAP_H, 1, WALL_FACE_H - WALL_CAP_H);
  }
};

const muro: ArtModule["drawSouthWall"] = (ctx, x, y, w, style, opts = {}) => {
  const estilo = claveEstilo(style);
  for (const [a, b] of solidSegments(x, w, opts.doorways)) {
    drawTiled(ctx, a, b, y, TILE, (tx) => lienzos.get(`s|${estilo}|${tx & 1}`, () => toCanvas(muroSur(style, tx & 1))));
  }
};

const tapa: ArtModule["drawWallTop"] = (ctx, x, y, w, h, style) => {
  const c = colorTapa(style);
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = shade(c, 0.1);
  ctx.fillRect(x, y, w, 1);
  if (w > 2) ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = shade(c, -0.06);
  if (h > 2) ctx.fillRect(x, y + h - 1, w, 1);
  if (w > 2) ctx.fillRect(x + w - 1, y, 1, h);
};

const avatar: ArtModule["avatarCanvas"] = (seed, opts = {}) => {
  const escala = Math.max(1, Math.round(opts.scale ?? 3));
  return lienzos.get(`a|${seed}|${opts.look ?? ""}|${opts.sub === true}|${escala}|${partsKey(opts.parts)}`, () => {
    const busto = dibujarRobot({ appearance: aspectoDeRobot(seed, opts), dir: "down", pose: "stand", frame: 0 }).buf.crop(2, 2, CHAR_W - 4, 20);
    const c = document.createElement("canvas");
    c.width = busto.w * escala;
    c.height = busto.h * escala;
    const ctx = c.getContext("2d");
    if (ctx !== null) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(toCanvas(busto), 0, 0, c.width, c.height);
    }
    return c;
  });
};

export const arteLifeos: ArtModule = {
  appearanceFromSeed: aspectoDeRobot,
  characterSprite: robot,
  poseFrameCount,
  poseFrameDuration,
  furnitureSprites: (kind, variant, state, opts = {}) => {
    const n = normalizeFurniture(kind, variant, state, opts.seed);
    return muebles.get(`${kind}|${n.variant ?? ""}|${n.state}|${n.vseed}`, () => {
      const f = dibujarMueble(kind, n.variant, n.state, n.vseed);
      return f.front === undefined ? { base: toSprite(f.base) } : { base: toSprite(f.base), front: toSprite(f.front) };
    });
  },
  drawFloor: suelo,
  drawRug: (ctx, x, y, w, h, color) => {
    const [rw, rh] = [Math.max(4, Math.round(w)), Math.max(4, Math.round(h))];
    ctx.drawImage(lienzos.get(`r|${rw}|${rh}|${color}`, () => toCanvas(alfombra(rw, rh, color))), Math.round(x), Math.round(y));
  },
  drawWallFace: pared,
  drawWallTop: tapa,
  drawSouthWall: muro,
  drawScreen: dibujarPantalla,
  drawBoard,
  drawWindowView,
  drawClock: dibujarReloj,
  footballLance,
  roomTheme: temaDeSala,
  iconSprite: (name) => sueltos.get(`i|${name}`, () => toSprite(dibujarIcono(name))),
  avatarCanvas: avatar,
  propSprite: (kind, seed) => {
    const s = objetoExterior(kind, seed);
    return s === null ? null : sueltos.get(`p|${kind}|${seed % 7}`, () => toSprite(s));
  },
  carSprite: (variant, flip) => sueltos.get(`c|${variant % 6}|${flip}`, () => toSprite(vehiculo(variant, flip))),
};
