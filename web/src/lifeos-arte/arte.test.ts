// @vitest-environment node
import type { FloorKind, IconName, WallPattern } from "../habblaud/art/api";
import { ICON_NAMES } from "../habblaud/art/icons";
import { objetoExterior, TIPOS_DE_EXTERIOR, vehiculo } from "./exterior";
import { dibujarIcono } from "./iconos";
import { caraDePared, muroSur } from "./superficies/paredes";
import { alfombra, bloqueDeSuelo } from "./superficies/suelos";
import { temaDeSala } from "./tema";

const SUELOS: FloorKind[] = ["carpet", "wood", "tile_check", "tile_white", "concrete", "marble", "grass", "sidewalk", "street"];
const PATRONES: WallPattern[] = ["plain", "stripes", "tiles", "wood_panel", "brick", "glass", "marble"];

describe("superficies", () => {
  it("los suelos son opacos, deterministas y distintos entre sí", () => {
    const vistos = new Set<string>();
    for (const k of SUELOS) {
      const b = bloqueDeSuelo(k, -1, 2, { seed: 5 });
      expect(b.countOpaque(), k).toBe(b.w * b.h);
      expect(bloqueDeSuelo(k, -1, 2, { seed: 5 }).data, k).toEqual(b.data);
      vistos.add(b.data.join(","));
    }
    expect(vistos.size).toBe(SUELOS.length);
  });

  it("cada patrón de pared se distingue y conserva la altura", () => {
    const caras = PATRONES.map((pattern) => caraDePared({ base: "#e8eef5", trim: "#5f8fd0", pattern }, 1));
    expect(new Set(caras.map((c) => c.data.join(","))).size).toBe(PATRONES.length);
    for (const c of caras) expect([c.w, c.h]).toEqual([16, 32]);
    expect(muroSur({ base: "#e8eef5", exterior: true }, 0).countOpaque()).toBe(256);
  });

  it("la alfombra tiene el tamaño pedido", () => {
    const b = alfombra(40, 24, "#4d7fc4");
    expect([b.w, b.h, b.countOpaque()]).toEqual([40, 24, 40 * 24 - 4]);
  });
});

describe("temas, iconos y exterior", () => {
  it("salas seguidas reciben temas distintos y admite semillas negativas", () => {
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((s) => temaDeSala(s).accent)).size).toBe(8);
    expect(temaDeSala(-1)).toEqual(temaDeSala(7));
  });

  it("todos los iconos existen y se distinguen", () => {
    const px = (n: IconName) => { const i = dibujarIcono(n); expect(i.ay).toBe(i.buf.h); return `${i.buf.w}:${i.buf.data.join(",")}`; };
    // Los dos relojes de arena son el mismo dibujo en dos momentos.
    expect(new Set(ICON_NAMES.map(px)).size).toBe(ICON_NAMES.length);
  });

  it("dibuja todo el exterior salvo el pavimento, que es del mundo", () => {
    expect([...TIPOS_DE_EXTERIOR].sort()).toEqual(["bench", "bush", "flowers", "hedge", "lamp", "parasol", "pine", "rock", "totem", "tree"]);
    for (const k of TIPOS_DE_EXTERIOR) for (let s = 0; s < 7; s++) expect(objetoExterior(k, s)?.buf.countOpaque() ?? 0, k).toBeGreaterThan(20);
    expect(objetoExterior("paving", 0)).toBeNull();
  });

  it("los vehículos miran a los dos lados", () => {
    expect(vehiculo(1, true).buf.flipped().data).toEqual(vehiculo(1, false).buf.data);
    expect(new Set([0, 1, 2, 3, 4, 5].map((v) => vehiculo(v, false).buf.data.join(","))).size).toBe(6);
  });
});
