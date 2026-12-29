// Fuente de datos de la muestra: entrega el edificio inventado y lo hace avanzar. Sin red.
import type { AgentInfo, FeedItem, OfficeSnapshot, RoomInfo } from "../../habblaud/shared/types";
import type { ConnectionState, SnapshotSource, SourceEvents } from "../../habblaud/world/source";
import { edificioDeMuestra } from "./datos";

const TURNO_MS = 15_000;

export class FuenteDeMuestra implements SnapshotSource {
  readonly feed: FeedItem[] = [];
  readonly connection: ConnectionState = "mock";
  readonly mock = true;
  readonly replaying = false;
  readonly nextRetryAt = null;
  #turno = 0;
  #snapshot: OfficeSnapshot = edificioDeMuestra(0, Date.now());
  readonly #oyentes = new Set<(s: OfficeSnapshot) => void>();
  #reloj: ReturnType<typeof setInterval> | null = null;

  get snapshot(): OfficeSnapshot {
    return this.#snapshot;
  }

  /** Solo hay snapshots: la muestra no tiene avisos, actividad ni conexión. */
  on<K extends keyof SourceEvents>(event: K, cb: (value: SourceEvents[K]) => void): () => void {
    if (event !== "snapshot") return () => undefined;
    const oyente = cb as (s: OfficeSnapshot) => void;
    this.#oyentes.add(oyente);
    return () => this.#oyentes.delete(oyente);
  }

  agent(id: string): AgentInfo | undefined {
    return this.#snapshot.agents.find((a) => a.id === id);
  }

  room(id: string): RoomInfo | undefined {
    return this.#snapshot.rooms.find((r) => r.id === id);
  }

  agentsInRoom(roomId: string): AgentInfo[] {
    return this.#snapshot.agents.filter((a) => a.roomId === roomId);
  }

  reconnectNow(): void {
    this.avanzar();
  }

  avanzar(): void {
    this.#turno += 1;
    this.#snapshot = edificioDeMuestra(this.#turno, Date.now());
    for (const cb of this.#oyentes) cb(this.#snapshot);
  }

  start(): void {
    this.#reloj ??= setInterval(() => this.avanzar(), TURNO_MS);
  }

  stop(): void {
    if (this.#reloj !== null) clearInterval(this.#reloj);
    this.#reloj = null;
  }
}
