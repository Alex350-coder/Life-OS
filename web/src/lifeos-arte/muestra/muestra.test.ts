// @vitest-environment node
import { isWorldId } from "../../habblaud/shared/world/office-from-world";
import { edificioDeMuestra } from "./datos";
import { FuenteDeMuestra } from "./fuente";
import { enlace, leerVista } from "./vista";

afterEach(() => vi.useRealTimers());

describe("datos de la muestra", () => {
  it("son inventados y no comparten el guardado del edificio real", () => {
    const s = edificioDeMuestra(0, 1000);
    expect(s.meta.demo).toBe(true);
    expect(s.agents).toHaveLength(6);
    expect(s.agents.every((a) => isWorldId(a.id))).toBe(true);
    expect(s.agents.every((a) => s.rooms.some((r) => r.id === a.roomId))).toBe(true);
  });

  it("cada turno cambia el estado, y quien espera dice por qué", () => {
    const estados = [0, 1, 2, 3].map((t) => edificioDeMuestra(t, 0).agents[0]);
    expect(new Set(estados.map((a) => a?.activity?.text)).size).toBe(4);
    for (const a of estados) expect(a?.waitingFor !== undefined).toBe(a?.status === "waiting");
  });
});

describe("fuente de la muestra", () => {
  it("avanza sola, avisa a quien escucha y se detiene", () => {
    vi.useFakeTimers();
    const f = new FuenteDeMuestra();
    const oyente = vi.fn();
    const soltar = f.on("snapshot", oyente);
    f.on("notice", oyente)();
    f.start();
    f.start();
    vi.advanceTimersByTime(15_000);
    expect(oyente).toHaveBeenCalledTimes(1);
    expect(f.snapshot.rev).toBe(2);
    soltar();
    f.reconnectNow();
    expect(oyente).toHaveBeenCalledTimes(1);
    f.stop();
    f.stop();
    vi.advanceTimersByTime(60_000);
    expect(f.snapshot.rev).toBe(3);
  });

  it("encuentra agentes y salas", () => {
    const f = new FuenteDeMuestra();
    const sala = f.room("sala-jefe");
    expect(sala?.name).toBe("Oficina del Jefe");
    expect(f.agentsInRoom("sala-jefe").map((a) => a.name)).toEqual(["Jefe"]);
    expect(f.agent("world:muestra-jefe")?.name).toBe("Jefe");
    expect(f.agent("jefe")).toBeUndefined();
  });
});

describe("vista en la URL", () => {
  it("usa valores por defecto ante algo desconocido", () => {
    expect(leerVista("?vista=x&arte=y&luz=z")).toEqual({ vista: "edificio", arte: "nuevo", luz: "dia" });
  });

  it("el enlace cambia solo lo pedido", () => {
    const v = leerVista("?vista=galeria&arte=actual&luz=noche");
    expect(leerVista(enlace(v, { arte: "nuevo" }))).toEqual({ ...v, arte: "nuevo" });
  });
});
