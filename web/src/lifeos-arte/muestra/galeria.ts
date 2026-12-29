// Galería de la muestra: cada pieza del arte elegido, en lienzos pequeños ampliados por CSS.
import {
  FURNITURE, TILE, type ArtModule, type Dir, type FloorKind, type FurnitureKind, type IconName, type Pose, type Rect, type ScreenMode,
  type Sprite, type SpriteRectName, type WallPattern,
} from "../../habblaud/art/api";
import { h } from "../../habblaud/ui/dom";
import { hash32 } from "../../habblaud/shared/hash";
import { carSprite, propSprite } from "../../habblaud/world/render/props";

const ESCALA = 3;
const DIRS: readonly Dir[] = ["down", "left", "up", "right"];

export const POSES: Readonly<Record<Pose, string>> = {
  stand: "De pie", walk: "Caminar", run: "Correr", sit: "Sentado", type: "Teclear", sleep: "Dormir", drink: "Beber", use: "Usar máquina",
  raise_hand: "Pide atención", talk: "Hablar", stretch: "Estirarse", read: "Leer", play: "Jugar", wait: "Esperar", cheer: "Celebrar",
  laugh: "Reír", game: "Mando", rps: "Piedra, papel…", groom: "Arreglarse", sulk: "Triste",
};
const MUEBLES: Readonly<Record<FurnitureKind, string>> = {
  desk: "Consola", desk_back: "Consola por detrás", office_chair_front: "Silla de frente", office_chair: "Silla", bookshelf: "Archivo de memoria",
  filing_cabinet: "Archivador", printer: "Impresora 3D", trash_bin: "Reciclador", plant_small: "Planta", plant_tall: "Cápsula de planta",
  glass_partition: "Mampara", binder_shelf: "Módulos", meeting_table: "Mesa holográfica", stool: "Taburete", floor_lamp: "Lámpara",
  water_cooler: "Refrigerante", whiteboard: "Tablero", window: "Ventana", clock: "Reloj", poster: "Cartel", painting: "Cuadro",
  tv: "Televisor", light_switch: "Interruptor", elevator: "Ascensor", door_frame: "Puerta", sign: "Placa", mirror: "Espejo",
  shelf_wall: "Repisa", counter: "Encimera", counter_sink: "Lavado", coffee_machine: "Aceite caliente", microwave: "Soldador",
  fridge: "Baterías", vending_machine: "Repuestos", cafe_table: "Mesa", cafe_chair: "Silla de mesa", sofa: "Banco de recarga",
  armchair: "Butaca", coffee_table: "Mesa baja", pingpong_table: "Hockey de aire", beanbag: "Puf", arcade: "Recreativa",
  toilet_stall: "Mantenimiento", sink: "Lavamanos", reception_desk: "Recepción", bench: "Banca",
};
const SUELOS: Readonly<Record<FloorKind, string>> = {
  carpet: "Sala", wood: "Descanso", tile_check: "Copa", tile_white: "Mantenimiento", concrete: "Pasillo", marble: "Recepción",
  grass: "Césped", sidewalk: "Acera", street: "Calle",
};
const PAREDES: Readonly<Record<WallPattern, string>> = {
  plain: "Lisa", stripes: "Franjas", tiles: "Losetas", wood_panel: "Zócalo", brick: "Bloques", glass: "Vidrio", marble: "Recepción",
};
const EXTERIOR = {
  tree: "Árbol", pine: "Pino", bush: "Arbusto", flowers: "Jardinera", hedge: "Seto", lamp: "Farola", bench: "Banco", rock: "Roca",
  parasol: "Techo", totem: "Tótem",
} as const;
const ICONOS: readonly IconName[] = [
  "alert", "question", "zzz", "check", "heart", "coffee", "idea", "sweat", "star", "lightning", "chat", "box", "hourglass", "hourglass_flip",
  "cobweb", "storm", "wave", "coin", "sparkle", "trophy", "hand_rock", "hand_paper", "hand_scissors",
];

function lienzo(w: number, alto: number, nombre: string): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  const c = h("canvas", { class: "ar-lienzo", attrs: { width: w, height: alto, role: "img", "aria-label": nombre } });
  return { c, ctx: c.getContext("2d") };
}

function ficha(nombre: string, ...contenido: Node[]): HTMLElement {
  return h("figure", { class: "ar-ficha" }, h("div", { class: "ar-ficha__arte" }, ...contenido), h("figcaption", { text: nombre }));
}

function seccion(id: string, titulo: string, fichas: readonly HTMLElement[]): HTMLElement {
  return h("section", { class: "ar-seccion", attrs: { "aria-labelledby": id } }, h("h2", { text: titulo, attrs: { id } }), h("div", { class: "ar-rejilla" }, ...fichas));
}

function deSprite(s: Sprite, nombre: string): HTMLCanvasElement {
  const { c, ctx } = lienzo(s.canvas.width, s.canvas.height, nombre);
  ctx?.drawImage(s.canvas, 0, 0);
  return c;
}

/** Un personaje animado; devuelve cómo repintarlo en el instante `t`. */
type Animado = (t: number) => void;

function personaje(art: ArtModule, seed: number, pose: Pose, dir: Dir, nombre: string, animados: Animado[]): HTMLCanvasElement {
  const appearance = art.appearanceFromSeed(seed, { look: seed % 2 === 0 ? "f" : "m" });
  const primero = art.characterSprite({ appearance, dir, pose, frame: 0 });
  const { c, ctx } = lienzo(primero.canvas.width, primero.canvas.height, nombre);
  const pintar: Animado = (t) => {
    if (ctx === null) return;
    const frame = Math.floor(t / art.poseFrameDuration(pose)) % art.poseFrameCount(pose);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(art.characterSprite({ appearance, dir, pose, frame }).canvas, 0, 0);
  };
  pintar(0);
  animados.push(pintar);
  return c;
}

function rellenar(art: ArtModule, ctx: CanvasRenderingContext2D, kind: FurnitureKind, s: Sprite): void {
  const zona = (nombre: SpriteRectName, dibujar: (r: Rect) => void) => {
    const r = s.rects?.[nombre];
    if (r !== undefined) dibujar(r);
  };
  const modo: ScreenMode = kind === "arcade" ? "game" : "standby";
  zona("screen", (r) => art.drawScreen(ctx, r, modo, 1000, 3));
  zona("tv", (r) => art.drawScreen(ctx, r, "standby", 1000, 3));
  zona("face", (r) => art.drawClock(ctx, r, new Date(2026, 0, 1, 10, 42)));
  zona("glass", (r) => {
    if (kind !== "window") return;
    ctx.globalCompositeOperation = "destination-over";
    art.drawWindowView(ctx, r, 11, 0, 3);
    ctx.globalCompositeOperation = "source-over";
  });
}

function mueble(art: ArtModule, kind: FurnitureKind, variante: string | undefined): HTMLCanvasElement {
  const f = art.furnitureSprites(kind, variante, 0, { seed: 0 });
  const capas = f.front === undefined ? [f.base] : [f.base, f.front];
  const ax = Math.max(...capas.map((s) => s.ax));
  const ay = Math.max(...capas.map((s) => s.ay));
  const w = ax + Math.max(...capas.map((s) => s.canvas.width - s.ax));
  const alto = ay + Math.max(...capas.map((s) => s.canvas.height - s.ay));
  const { c, ctx } = lienzo(w, alto, `${MUEBLES[kind]} ${variante ?? ""}`.trim());
  if (ctx === null) return c;
  for (const s of capas) ctx.drawImage(s.canvas, ax - s.ax, ay - s.ay);
  ctx.save();
  ctx.translate(ax - f.base.ax, ay - f.base.ay);
  rellenar(art, ctx, kind, f.base);
  ctx.restore();
  return c;
}

function claves<K extends string>(r: Readonly<Record<K, unknown>>): K[] {
  return Object.keys(r) as K[];
}

function robots(art: ArtModule, animados: Animado[]): HTMLElement[] {
  const conocidos = [["Tú", "propietario"], ["Jefe", "jefe"], ["Coach", "coach"]] as const;
  return [
    ...conocidos.map(([nombre, id]) => ficha(nombre, ...DIRS.map((d) => personaje(art, hash32(id), "walk", d, `${nombre}, ${d}`, animados)))),
    ...Array.from({ length: 12 }, (_, i) => ficha(`Especialista ${i + 1}`, personaje(art, hash32(`ejemplo-${i}`), "stand", "down", `Especialista ${i + 1}`, animados))),
  ];
}

function superficies(art: ArtModule): HTMLElement[] {
  const lado = TILE * 3;
  const suelos = claves(SUELOS).map((k) => {
    const { c, ctx } = lienzo(lado, lado, `Suelo ${SUELOS[k]}`);
    const tema = art.roomTheme(0);
    if (ctx !== null) art.drawFloor(ctx, k, 0, 0, lado, lado, k === "carpet" ? { seed: 1, tint: tema.carpet, tint2: tema.carpet2 } : { seed: 1 });
    return ficha(`Suelo: ${SUELOS[k]}`, c);
  });
  const paredes = claves(PAREDES).map((pattern) => {
    const { c, ctx } = lienzo(lado, 32, `Pared ${PAREDES[pattern]}`);
    if (ctx !== null) art.drawWallFace(ctx, 0, 0, lado, { base: "#e8eef5", trim: "#5f8fd0", pattern });
    return ficha(`Pared: ${PAREDES[pattern]}`, c);
  });
  return [...suelos, ...paredes];
}

function exterior(art: ArtModule): HTMLElement[] {
  const objetos = claves(EXTERIOR).map((kind) => {
    const s = art.propSprite?.(kind, 1) ?? propSprite({ kind, x: 0, y: 0, seed: 1 });
    return ficha(EXTERIOR[kind], deSprite(s, EXTERIOR[kind]));
  });
  const coches = [0, 1, 2, 3, 4, 5].map((v) => ficha(`Vehículo ${v + 1}`, deSprite((art.carSprite ?? carSprite)(v, false), `Vehículo ${v + 1}`)));
  return [...objetos, ...coches];
}

export interface Galeria {
  el: HTMLElement;
  /** Avanza las animaciones al instante `t` (ms). */
  pintar: Animado;
}

export function crearGaleria(art: ArtModule): Galeria {
  const animados: Animado[] = [];
  const poses = claves(POSES).map((p) => ficha(POSES[p], ...DIRS.slice(0, 3).map((d) => personaje(art, hash32("coach"), p, d, `${POSES[p]}, ${d}`, animados))));
  const muebles = claves(MUEBLES).map((k) => ficha(MUEBLES[k], ...(FURNITURE[k].variants ?? [undefined]).map((v) => mueble(art, k, v))));
  const avatares = ["propietario", "jefe", "coach"].map((id) => ficha(`Avatar: ${id}`, art.avatarCanvas(hash32(id), { scale: ESCALA })));
  const el = h("main", { class: "ar-galeria" },
    seccion("ar-personajes", "Personajes", [...robots(art, animados), ...avatares]),
    seccion("ar-poses", "Poses", poses),
    seccion("ar-superficies", "Suelos y paredes", superficies(art)),
    seccion("ar-muebles", "Muebles", muebles),
    seccion("ar-exterior", "Exterior", exterior(art)),
    seccion("ar-iconos", "Iconos de estado", ICONOS.map((n) => ficha(n, deSprite(art.iconSprite(n), n)))),
  );
  return { el, pintar: (t) => { for (const p of animados) p(t); } };
}
