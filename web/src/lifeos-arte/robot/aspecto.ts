// Aspecto de cada robot a partir de su semilla (puro). Usa el tipo Appearance del contrato, reinterpretado:
// skin = metal de manos y juntas, top = carcasa, topAccent = detalle, eyes = luz de la cara, hair = luz de la
// antena, hairStyle = forma de la cabeza, accessory = antena y topStyle = pecho.
import type { Accessory, Appearance, HairStyle, TopStyle } from "../../habblaud/art/api";
import type { AppearanceParts } from "../../habblaud/shared/appearance";
import { hash32, mulberry32 } from "../../habblaud/shared/hash";

/** La semilla del propietario en el adaptador: hash32(OWNER_ID). */
export const SEMILLA_PROPIETARIO = hash32("propietario");
export const COLOR_PROPIETARIO = "#f0b429";

const CARCASAS = ["#e9edf2", "#5aa9e6", "#ef7d57", "#57b894", "#9b7fd4", "#e76f8f", "#4f6d9a", "#46b8c4"] as const;
const DETALLES = ["#2f4a6d", "#f2c14e", "#e9edf2", "#33c6b8", "#e05a5a"] as const;
const METALES = ["#c3cbd6", "#aab6c5", "#d2cfc6"] as const;
const LUCES = ["#6ff2e2", "#8fe3ff", "#a8f58c", "#ffd36b"] as const;
export const CABEZAS = ["buzz", "bob", "short", "bald"] as const satisfies readonly HairStyle[];
export const ANTENAS = ["none", "headphones", "bow", "cap"] as const satisfies readonly Accessory[];
export const PECHOS = ["tshirt", "polo", "jacket", "hoodie"] as const satisfies readonly TopStyle[];
const PLACA_SUBAGENTE = "#f2b33d";

interface Opciones {
  look?: "f" | "m";
  sub?: boolean;
  parts?: AppearanceParts;
}

export function aspectoDeRobot(seed: number, opts: Opciones = {}): Appearance {
  const azar = mulberry32(seed >>> 0);
  const elegir = <T>(lista: readonly [T, ...T[]]): T => lista[Math.floor(azar() * lista.length)] ?? lista[0];
  const carcasa = elegir(CARCASAS);
  const detalle = elegir(DETALLES);
  const luz = elegir(LUCES);
  const robot: Appearance = {
    skin: elegir(METALES),
    hair: elegir(LUCES),
    hairStyle: elegir(CABEZAS),
    eyes: luz,
    top: seed >>> 0 === SEMILLA_PROPIETARIO ? COLOR_PROPIETARIO : carcasa,
    topAccent: detalle === carcasa ? "#2f4a6d" : detalle,
    topStyle: elegir(PECHOS),
    bottom: "#59647a",
    shoes: "#3d465a",
    accessory: elegir(ANTENAS),
    accessoryColor: "#59647a",
    lanyard: opts.sub === true ? PLACA_SUBAGENTE : null,
    look: opts.look ?? (azar() < 0.5 ? "f" : "m"),
    facialHair: "none",
    bottomStyle: "pants",
  };
  return { ...robot, ...opts.parts };
}
