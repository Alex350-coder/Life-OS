// Casillas para completar las tareas de hoy (ADR-0025): las del plan de hoy y las que vencen hoy.
// Marcar completa al instante y desmarcar lo deshace; si el servidor lo rechaza, la casilla vuelve a
// como estaba y el error se ve en la ventana. Las rutas quedan en `data-rutas` para la prueba de inventario.
import type { Task } from "../../api/types";
import { h } from "../../habblaud/ui/dom";
import { RUTA } from "../acciones";

/** Completada, o actividad repetible con la sesión de hoy hecha (ADR-0027). */
export function hechaHoy(t: Task): boolean {
  return t.status === "completada" || t.done_today;
}

/** Del plan de hoy o con vencimiento hoy, sin canceladas; primero las pendientes. */
export function tareasDelDia(tareas: readonly Task[], dia: string, delPlan: ReadonlySet<string>): Task[] {
  const del = tareas.filter((t) => t.id !== null && t.status !== "cancelada" && (delPlan.has(t.id) || t.due === dia));
  const hecha = (t: Task) => (hechaHoy(t) ? 1 : 0);
  return [...del].sort((a, b) => hecha(a) - hecha(b));
}

export function casillaTarea(t: Task, cambiar: (t: Task, marcada: boolean) => Promise<boolean>): HTMLElement {
  const input = h("input", { class: "lo-check__box", type: "checkbox", attrs: { "data-rutas": `${RUTA.completar}|${RUTA.reabrir}` } });
  input.checked = hechaHoy(t);
  const detalle = [t.area, t.frequency === null ? null : `${t.frequency} por semana`, t.due === null ? null : `vence ${t.due}`].filter((x): x is string => x !== null).join(" · ");
  const fila = h(
    "label",
    { class: `lo-check lo-hecha${input.checked ? " lo-hecha--si" : ""}` },
    input,
    h("span", { class: "lo-check__label lo-hecha__titulo", text: t.title }),
    detalle === "" ? null : h("span", { class: "lo-hecha__meta", text: detalle }),
  );
  input.addEventListener("change", () => {
    const marcada = input.checked;
    input.disabled = true;
    void cambiar(t, marcada).then((hecho) => {
      input.disabled = false;
      if (!hecho) input.checked = !marcada; // rechazado: la casilla dice la verdad
      fila.classList.toggle("lo-hecha--si", input.checked);
    });
  });
  return fila;
}
