// Composición del robot (puro). Usa el esqueleto de poses y los objetos en la mano de Habblaud; el cuerpo es propio.
// Orden de capas igual que el original: así los objetos y los muebles tapan lo mismo.
import type { CharacterFrameRequest } from "../../habblaud/art/api";
import {
  CHAR_AX, CHAR_AY, CHAR_H, CHAR_W, drawCostume, drawItem, itemPos, makeRig, paletteOf, POPCORN_PAL,
  type Arm, type Dc,
} from "../../habblaud/art/character/render";
import { PixelBuf } from "../../habblaud/art/core/pixbuf";
import type { BufSprite } from "../../habblaud/art/core/sprite";
import { dibujarCabeza } from "./cabeza";
import { dibujarBrazo, dibujarBrazosCruzados, dibujarPiernas, dibujarTronco } from "./cuerpo";

const ALTURA_CABEZA = 16;
const CON_SOMBRERO: ReadonlySet<string> = new Set(["santa", "witch", "pumpkin"]);
/** De espaldas, estas poses esconden las manos tras la cabeza («use» no: la pinza alzada debe verse). */
const MANOS_TRAS_CABEZA: ReadonlySet<string> = new Set(["type", "drink"]);

const levantado = (brazo: Arm): boolean => (brazo.pts.at(-1)?.[1] ?? ALTURA_CABEZA) < ALTURA_CABEZA;

function capa({ b, r }: Dc): void {
  b.rect(5 + r.lean, 18 + r.ub, 14, 8, "#35283e");
  b.rect(6 + r.lean, 19 + r.ub, 12, 6, "#702743");
}

interface Capas {
  cabeza: () => void;
  objeto: () => void;
  brazos: (cuales: (brazo: Arm) => boolean) => void;
}

function componerPerfil(dc: Dc, c: Capas): void {
  dibujarBrazo(dc, dc.r.armA, true);
  dibujarPiernas(dc);
  dibujarTronco(dc);
  c.cabeza();
  if (!dc.r.itemBehind) c.objeto();
  dibujarBrazo(dc, dc.r.armB);
}

/** Objeto en un sitio fijo (el cubo de palomitas o el mando). */
function componerObjetoFijo(dc: Dc, c: Capas): void {
  dibujarPiernas(dc);
  dibujarTronco(dc);
  if (dc.r.view === "up") {
    c.objeto();
    c.brazos(() => true);
    c.cabeza();
    return;
  }
  c.cabeza();
  c.objeto();
  c.brazos(() => true);
}

function componerFrente(dc: Dc, c: Capas, pose: string): void {
  const { r } = dc;
  const ocultas = r.view === "up" && MANOS_TRAS_CABEZA.has(pose);
  const cruzados = r.crossFront !== null;
  dibujarPiernas(dc);
  dibujarTronco(dc);
  if (!cruzados) c.brazos((brazo) => ocultas || !levantado(brazo));
  c.cabeza();
  if (cruzados) dibujarBrazosCruzados(dc, r.crossFront === 1);
  if (!r.itemBehind) {
    c.objeto();
    if (r.twoHands) c.brazos(() => true);
  }
  if (!cruzados && !ocultas) c.brazos(levantado);
}

function detalles({ b, r, a }: Dc): void {
  if (r.tapAt !== null) b.rect(r.tapAt[0] + r.lean, r.tapAt[1] + r.ub, 1, 2, a.skin);
  if (r.kernelAt !== null) {
    const [x, y] = r.kernelAt;
    b.set(x + r.lean, y + r.ub, POPCORN_PAL["p"]);
    b.set(x + 1 + r.lean, y + r.ub, POPCORN_PAL["y"]);
  }
}

export function dibujarRobot(req: CharacterFrameRequest): BufSprite {
  if (req.dir === "right") {
    const izq = dibujarRobot({ ...req, dir: "left" });
    return { buf: izq.buf.flipped(), ax: CHAR_W - izq.ax, ay: izq.ay };
  }
  const view = req.dir === "left" ? "side" : req.dir;
  const dc: Dc = { b: new PixelBuf(CHAR_W, CHAR_H), a: req.appearance, p: paletteOf(req.appearance), r: makeRig(req, view) };
  const { b, r } = dc;
  const sitio = itemPos(dc);
  const capas: Capas = {
    cabeza: () => {
      dibujarCabeza(dc, req.pose === "raise_hand", !CON_SOMBRERO.has(req.costume ?? ""));
      drawCostume(dc, req.costume);
    },
    objeto: () => {
      if (sitio !== null) drawItem(dc, sitio[0], sitio[1]);
    },
    brazos: (cuales) => {
      for (const brazo of [r.armA, r.armB]) if (cuales(brazo)) dibujarBrazo(dc, brazo);
    },
  };
  if (req.costume === "vampire") capa(dc);
  if (r.itemBehind) capas.objeto();
  if (view === "side") componerPerfil(dc, capas);
  else if (r.itemAt !== null) componerObjetoFijo(dc, capas);
  else componerFrente(dc, capas, req.pose);
  detalles(dc);
  b.outline();
  if (!r.seated) b.shadow(CHAR_AX, CHAR_AY - 0.5, 6, 2, "#1c2034", 0.2);
  return { buf: b, ax: CHAR_AX, ay: CHAR_AY };
}
