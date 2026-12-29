// Catálogo de la estación: cada tipo del contrato con su dibujo. El `Record` obliga a cubrirlos todos.
import type { FurnitureKind } from "../../habblaud/art/api";
import { trim, type BufFurniture } from "../../habblaud/art/core/sprite";
import { normalizeFurniture } from "../../habblaud/art/furniture/index";
import * as C from "./comunes";
import * as P from "./pared";
import * as T from "./trabajo";

type Dibujo = (variante: string | undefined, estado: number, semilla: number) => BufFurniture;

const CATALOGO: Readonly<Record<FurnitureKind, Dibujo>> = {
  desk: (v, _, s) => T.consola(v, s),
  desk_back: (v, _, s) => T.consolaDetras(v, s),
  office_chair_front: (v) => T.sillaFrente(v),
  office_chair: (v) => T.silla(v),
  bookshelf: (_v, _e, s) => T.memoria(s, 32),
  filing_cabinet: () => T.archivador(),
  printer: () => T.impresora(),
  trash_bin: () => T.reciclador(),
  plant_small: (v, _, s) => T.plantaPequena(v, s),
  plant_tall: (v, _, s) => T.plantaAlta(v, s),
  glass_partition: (v) => T.mampara(v),
  binder_shelf: (_v, _e, s) => T.memoria(s, 16),
  meeting_table: (_v, _e, s) => T.mesaReunion(s),
  stool: () => T.taburete(),
  floor_lamp: () => T.lampara(),
  water_cooler: () => T.refrigerante(),
  whiteboard: () => P.tablero(),
  window: () => P.ventana(),
  clock: () => P.reloj(),
  poster: (v) => P.cartel(v),
  painting: (_v, _e, s) => P.cuadro(s),
  tv: () => P.televisor(),
  light_switch: (v) => P.interruptor(v),
  elevator: (_v, e) => P.ascensor(e),
  door_frame: () => P.marcoPuerta(),
  sign: () => P.placa(),
  mirror: () => P.espejo(),
  shelf_wall: (_v, _e, s) => P.repisa(s),
  counter: (v) => C.modulo(v),
  counter_sink: () => C.moduloLavado(),
  coffee_machine: (_v, e) => C.dispensador(e),
  microwave: () => C.soldador(),
  fridge: () => C.baterias(),
  vending_machine: () => C.repuestos(),
  cafe_table: () => C.mesaRedonda(),
  cafe_chair: (v) => C.sillaMesa(v),
  sofa: (v) => C.sofa(v, 48),
  armchair: (v) => C.butaca(v),
  coffee_table: (_v, _e, s) => C.mesaBaja(s),
  pingpong_table: () => C.mesaJuego(),
  beanbag: (v) => C.puf(v),
  arcade: () => C.recreativa(),
  toilet_stall: (_v, e) => C.cabina(e),
  sink: () => C.lavamanos(),
  reception_desk: () => C.mostrador(),
  bench: () => C.banca(),
};

export function dibujarMueble(kind: FurnitureKind, variante?: string, estado?: number, semilla?: number): BufFurniture {
  const n = normalizeFurniture(kind, variante, estado, semilla);
  const f = CATALOGO[kind](n.variant, n.state, n.vseed);
  return f.front === undefined ? { base: trim(f.base) } : { base: trim(f.base), front: trim(f.front) };
}
