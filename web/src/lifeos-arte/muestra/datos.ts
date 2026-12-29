// Datos INVENTADOS de la muestra (/arte.html): nada de esto sale de la bóveda ni de la API.
// Los ids empiezan por «world:» para que el mundo guarde su juego social en una clave aparte del navegador
// (habblaud:world-wallet) y no mezcle la muestra con el edificio real.
import { hash32 } from "../../habblaud/shared/hash";
import type { Activity, ActivityKind, AgentInfo, AgentStatus, OfficeSnapshot, RoomInfo, TaskItem } from "../../habblaud/shared/types";

const PREFIJO = "world:muestra-";

interface Persona {
  id: string;
  nombre: string;
  rol: string;
  sala: string;
}

/** Los tres primeros usan la semilla real de la app: se ven como se verían en ella. */
const PERSONAS: readonly Persona[] = [
  { id: "propietario", nombre: "Tú", rol: "Propietario", sala: "Tu espacio" },
  { id: "jefe", nombre: "Jefe", rol: "Planificador", sala: "Oficina del Jefe" },
  { id: "coach", nombre: "Coach", rol: "Acompañante", sala: "Oficina del Coach" },
  { id: "ejemplo-lectura", nombre: "Lectura (ejemplo)", rol: "Especialista", sala: "Lectura (ejemplo)" },
  { id: "ejemplo-proyectos", nombre: "Proyectos (ejemplo)", rol: "Especialista", sala: "Proyectos (ejemplo)" },
  { id: "ejemplo-ingles", nombre: "Inglés (ejemplo)", rol: "Especialista", sala: "Inglés (ejemplo)" },
];

interface Momento {
  status: AgentStatus;
  kind: ActivityKind;
  icon: string;
  text: string;
  waitingFor?: string;
}

const TRABAJA: Momento = { status: "working", kind: "edit", icon: "✍️", text: "Trabajando (ejemplo)" };
const LEE: Momento = { status: "working", kind: "read", icon: "📖", text: "Leyendo (ejemplo)" };
const ESPERA: Momento = { status: "waiting", kind: "plan", icon: "📋", text: "Pendiente (ejemplo)", waitingFor: "revisar el ejemplo" };
const LIBRE: Momento = { status: "idle", kind: "wait", icon: "☕", text: "Descanso (ejemplo)" };
const CICLO = [TRABAJA, ESPERA, LIBRE, LEE] as const;

const TAREAS: readonly TaskItem[] = [
  { id: "ejemplo-1", title: "Tarea de ejemplo", status: "in_progress" },
  { id: "ejemplo-2", title: "Otra tarea de ejemplo", status: "pending" },
  { id: "ejemplo-3", title: "Tarea hecha de ejemplo", status: "completed" },
];

function agente(p: Persona, i: number, turno: number, ahora: number): AgentInfo {
  const m = CICLO[(i + turno) % CICLO.length] ?? LIBRE;
  const seed = hash32(p.id);
  const actividad: Activity = { id: `${p.id}:${turno}`, kind: m.kind, icon: m.icon, text: m.text, at: ahora };
  return {
    id: PREFIJO + p.id, kind: "main", roomId: `sala-${p.id}`, name: p.nombre, look: seed % 2 === 0 ? "f" : "m", role: p.rol,
    sessionId: "", account: "muestra", status: m.status, activity: actividad, recent: [actividad], tasks: [...TAREAS],
    startedAt: ahora, lastEventAt: ahora, statusSince: ahora, stats: { toolCalls: 0, tokensIn: 0, tokensOut: 0, subagents: 0 }, seed,
    ...(m.waitingFor === undefined ? {} : { waitingFor: m.waitingFor }),
  };
}

/** Edificio inventado; cada `turno` cambia el estado de todos para ver las animaciones. */
export function edificioDeMuestra(turno: number, ahora: number): OfficeSnapshot {
  const rooms: RoomInfo[] = PERSONAS.map((p, slot) => ({ id: `sala-${p.id}`, name: p.sala, path: "", slot, seed: hash32(p.id), createdAt: ahora }));
  return {
    rev: turno + 1, serverTime: ahora, rooms, agents: PERSONAS.map((p, i) => agente(p, i, turno, ahora)), accounts: [],
    meta: { demo: true, sources: [], startedAt: ahora, version: "muestra" },
  };
}
