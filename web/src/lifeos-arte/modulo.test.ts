// El módulo completo contra un lienzo falso (jsdom no dibuja): qué se pide al lienzo y qué se guarda en caché.
import { currentArt, setCurrentArt } from "../habblaud/art/active";
import * as habblaud from "../habblaud/art/index";
import { arteLifeos } from "./index";

interface Llamada { fn: string; args: unknown[] }

function contexto(): { ctx: CanvasRenderingContext2D; llamadas: Llamada[] } {
  const llamadas: Llamada[] = [];
  const base: Record<string, unknown> = {
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  };
  const ctx = new Proxy(base, {
    get: (t, k: string) => t[k] ?? ((...args: unknown[]) => { llamadas.push({ fn: k, args }); }),
    set: (t, k: string, v) => { t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, llamadas };
}

beforeEach(() => {
  vi.stubGlobal("ImageData", class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => contexto().ctx) as never);
});
afterEach(() => {
  setCurrentArt(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("arte activo", () => {
  it("por defecto es el de Habblaud y se puede cambiar y volver", () => {
    expect(currentArt().roomTheme).toBe(habblaud.roomTheme);
    setCurrentArt(arteLifeos);
    expect(currentArt()).toBe(arteLifeos);
    setCurrentArt(null);
    expect(currentArt().roomTheme).toBe(habblaud.roomTheme);
  });
});

describe("arteLifeos", () => {
  const a = arteLifeos.appearanceFromSeed(1);

  it("guarda en caché los robots, también con fotogramas fuera de rango", () => {
    const s = arteLifeos.characterSprite({ appearance: a, dir: "down", pose: "walk", frame: 1 });
    expect(arteLifeos.characterSprite({ appearance: { ...a }, dir: "down", pose: "walk", frame: 5 })).toBe(s);
    expect([s.canvas.width, s.canvas.height]).toEqual([24, 34]);
  });

  it("devuelve la capa delantera solo si el mueble la tiene", () => {
    expect(arteLifeos.furnitureSprites("toilet_stall").front).toBeDefined();
    expect(arteLifeos.furnitureSprites("desk").front).toBeUndefined();
  });

  it("el suelo cubre justo el rectángulo pedido, con coordenadas negativas", () => {
    const { ctx, llamadas } = contexto();
    arteLifeos.drawFloor(ctx, "concrete", -16, -16, 160, 32, { seed: 1 });
    const area = llamadas.filter((l) => l.fn === "drawImage").reduce((n, l) => n + Number(l.args[7]) * Number(l.args[8]), 0);
    expect(area).toBe(160 * 32);
  });

  it("las paredes dejan libres las puertas", () => {
    const { ctx, llamadas } = contexto();
    const estilo = { base: "#e8eef5" };
    arteLifeos.drawWallFace(ctx, 0, 0, 64, estilo, { doorways: [{ x: 16, w: 32 }] });
    arteLifeos.drawSouthWall(ctx, 0, 0, 64, estilo, { doorways: [{ x: 16, w: 32 }] });
    const xs = llamadas.filter((l) => l.fn === "drawImage").map((l) => Number(l.args.length > 5 ? l.args[5] : l.args[1]));
    expect(xs.length).toBeGreaterThan(0);
    expect(xs.every((x) => x < 16 || x >= 48)).toBe(true);
    arteLifeos.drawWallTop(ctx, 0, 0, 16, 4, estilo);
    arteLifeos.drawRug(ctx, 0, 0, 32, 16, "#4d7fc4", 1);
  });

  it("las pantallas en reposo muestran una cara que parpadea y el reloj la hora", () => {
    const pinta = (t: number, modo: "standby" | "idle" | "code") => {
      const { ctx, llamadas } = contexto();
      arteLifeos.drawScreen(ctx, { x: 0, y: 0, w: 14, h: 9 }, modo, t, 0);
      return JSON.stringify(llamadas);
    };
    expect(pinta(0, "standby")).not.toBe(pinta(1000, "standby"));
    expect(pinta(1000, "idle")).not.toBe(pinta(1000, "standby"));
    expect(pinta(1000, "code")).not.toBe("[]");
    const reloj = (h: number) => {
      const { ctx, llamadas } = contexto();
      arteLifeos.drawClock(ctx, { x: 0, y: 0, w: 12, h: 12 }, new Date(2026, 0, 1, h, 5));
      return JSON.stringify(llamadas);
    };
    expect(reloj(7)).not.toBe(reloj(8));
  });

  it("avatares, iconos y exterior salen del mismo arte", () => {
    const c = arteLifeos.avatarCanvas(5, { scale: 2 });
    expect([c.width, c.height]).toEqual([40, 40]);
    expect(arteLifeos.avatarCanvas(5, { scale: 2 })).toBe(c);
    expect(arteLifeos.iconSprite("alert").canvas.width).toBeGreaterThan(5);
    expect(arteLifeos.propSprite?.("tree", 1)).not.toBeNull();
    expect(arteLifeos.propSprite?.("paving", 1)).toBeNull();
    expect(arteLifeos.carSprite?.(1, true)).not.toBe(arteLifeos.carSprite?.(1, false));
  });
});
