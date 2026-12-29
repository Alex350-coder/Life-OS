// @vitest-environment node
import type { Dir, HeldItem, Pose } from "../../habblaud/art/api";
import { appearanceKey } from "../../habblaud/art/character/appearance";
import { CHAR_AX, CHAR_AY, CHAR_H, CHAR_W, POSE_FRAMES } from "../../habblaud/art/character/render";
import type { PixelBuf } from "../../habblaud/art/core/pixbuf";
import { hash32 } from "../../habblaud/shared/hash";
import { aspectoDeRobot, COLOR_PROPIETARIO, SEMILLA_PROPIETARIO } from "./aspecto";
import { dibujarRobot } from "./dibujo";

const DIRS: Dir[] = ["down", "left", "up", "right"];
const POSES = Object.keys(POSE_FRAMES) as Pose[];
const HELD: HeldItem[] = [
  "none", "coffee", "water", "papers", "laptop", "book", "box", "paddle", "popcorn",
  "controller", "rock", "paper", "scissors", "phone", "lipstick", "comb",
];
const base = aspectoDeRobot(7);

const huella = (b: PixelBuf): string => b.data.join(",");
const techo = (b: PixelBuf): number => b.bounds()?.y ?? -1;
const pies = (b: PixelBuf): number => {
  let n = 0;
  for (let x = CHAR_AX - 5; x < CHAR_AX + 5; x++) if (b.alpha(x, CHAR_AY - 1) > 200) n++;
  return n;
};

describe("aspecto de los robots", () => {
  it("es determinista y varía entre semillas", () => {
    expect(aspectoDeRobot(42)).toEqual(aspectoDeRobot(42));
    expect(new Set(Array.from({ length: 40 }, (_, i) => appearanceKey(aspectoDeRobot(i)))).size).toBeGreaterThanOrEqual(36);
  });

  it("solo el propietario lleva su color", () => {
    expect(SEMILLA_PROPIETARIO).toBe(hash32("propietario"));
    expect(aspectoDeRobot(SEMILLA_PROPIETARIO).top).toBe(COLOR_PROPIETARIO);
    for (let i = 0; i < 300; i++) expect(aspectoDeRobot(i).top).not.toBe(COLOR_PROPIETARIO);
  });

  it("respeta look, subagente y piezas elegidas", () => {
    expect(aspectoDeRobot(3, { look: "f" }).look).toBe("f");
    expect(aspectoDeRobot(3).lanyard).toBeNull();
    expect(aspectoDeRobot(3, { sub: true }).lanyard).toMatch(/^#/);
    expect(aspectoDeRobot(3, { parts: { top: "#123456" } }).top).toBe("#123456");
  });
});

describe("dibujo de los robots", () => {
  it("cubre todas las poses, direcciones, fotogramas y objetos con el tamaño y el ancla del contrato", () => {
    for (const pose of POSES) {
      for (const dir of DIRS) {
        for (let frame = 0; frame < POSE_FRAMES[pose]; frame++) {
          for (const held of HELD) {
            for (const seated of [false, true]) {
              const s = dibujarRobot({ appearance: base, dir, pose, frame, held, seated });
              expect([s.buf.w, s.buf.h, s.ax, s.ay]).toEqual([CHAR_W, CHAR_H, CHAR_AX, CHAR_AY]);
              expect(s.buf.countOpaque(), `${pose}/${dir}/${frame}/${held}`).toBeGreaterThan(150);
            }
          }
        }
      }
    }
  });

  it("anima cada pose: ningún fotograma repite el anterior", () => {
    for (const pose of POSES) {
      for (const dir of DIRS) {
        for (let f = 0; f < POSE_FRAMES[pose]; f++) {
          const a = dibujarRobot({ appearance: base, dir, pose, frame: f });
          const b = dibujarRobot({ appearance: base, dir, pose, frame: f + 1 });
          expect(huella(a.buf) === huella(b.buf), `${pose}/${dir}/${f}`).toBe(false);
        }
      }
    }
  });

  it("en pie toca el suelo y al celebrar salta", () => {
    for (const dir of DIRS) {
      expect(pies(dibujarRobot({ appearance: base, dir, pose: "stand", frame: 0 }).buf), dir).toBeGreaterThan(2);
      expect(pies(dibujarRobot({ appearance: base, dir, pose: "cheer", frame: 1 }).buf), dir).toBe(0);
    }
  });

  it("la derecha es el espejo de la izquierda", () => {
    const l = dibujarRobot({ appearance: base, dir: "left", pose: "walk", frame: 1 });
    const r = dibujarRobot({ appearance: base, dir: "right", pose: "walk", frame: 1 });
    expect(huella(r.buf.flipped())).toBe(huella(l.buf));
  });

  it("sentado queda más bajo y triste baja la cabeza", () => {
    const alto = (pose: Pose, seated = false) => techo(dibujarRobot({ appearance: base, dir: "down", pose, frame: 0, seated }).buf);
    expect(alto("sit")).toBe(alto("stand") + 4);
    expect(alto("sulk")).toBeGreaterThan(alto("stand"));
  });

  it("la cara cambia con la pose: normal, dormido, contento y pidiendo atención", () => {
    const cara = (pose: Pose, frame = 0) => {
      const s = dibujarRobot({ appearance: base, dir: "down", pose, frame, seated: true }).buf;
      const y = techo(s);
      return huella(s.crop(6, y, 12, 18));
    };
    expect(new Set([cara("sit"), cara("sleep"), cara("laugh"), cara("raise_hand")]).size).toBe(4);
  });

  it("viste los disfraces de temporada en todas las poses y direcciones, sin mover el ancla", () => {
    for (const pose of POSES) {
      for (const dir of DIRS) {
        for (let frame = 0; frame < POSE_FRAMES[pose]; frame++) {
          const req = { appearance: base, dir, pose, frame };
          const sin = huella(dibujarRobot(req).buf);
          for (const costume of ["santa", "witch", "pumpkin", "vampire"] as const) {
            const s = dibujarRobot({ ...req, costume });
            expect(huella(s.buf) === sin, `${costume}/${pose}/${dir}/${frame}`).toBe(false);
            expect([s.ax, s.ay]).toEqual([CHAR_AX, CHAR_AY]);
          }
        }
      }
    }
  });
});
