// Ventana Constancia (ADR-0025): dos gráficos tipo GitHub de las últimas 53 semanas.
// - Tareas: un cuadro por día, más intenso cuantas más tareas completaste.
// - Gimnasio: sí, no o sin marcar.
// Arriba, «¿Fuiste al gimnasio hoy?» guarda sí o no en la nota del día. Nunca se deduce del plan.
import type { Constancy, ConstancyDay } from "../../api/types";
import { h } from "../../habblaud/ui/dom";
import { acciones } from "../acciones";
import { Ventana, pintar, seccion } from "../ventana";
import { fechaLarga } from "./mes";
import { columnas, etiquetasMes, nivel, rachas } from "./rejilla";

const SEMANAS = 53;
const DIAS = SEMANAS * 7;
const FILAS = ["lun", "", "mié", "", "vie", "", ""]; // como GitHub: solo algunas filas llevan nombre

type Pintor = (d: ConstancyDay) => { clase: string; texto: string };

const deTareas: Pintor = (d) => ({
  clase: `lo-celda lo-celda--${nivel(d.tasks)}`,
  texto: `${fechaLarga(d.day)}: ${d.tasks === 0 ? "ninguna tarea completada" : d.tasks === 1 ? "1 tarea completada" : `${d.tasks} tareas completadas`}`,
});

const deGimnasio: Pintor = (d) => ({
  clase: d.gym === null ? "lo-celda" : `lo-celda lo-celda--${d.gym ? "si" : "no"}`,
  texto: `${fechaLarga(d.day)}: ${d.gym === null ? "sin marcar" : d.gym ? "fuiste" : "no fuiste"}`,
});

function grafico(id: string, dias: readonly ConstancyDay[], pintor: Pintor, resumen: string): HTMLElement {
  const cols = columnas(dias);
  const meses = etiquetasMes(cols);
  const cabecera = h(
    "div",
    { class: "lo-rejilla__meses", attrs: { "aria-hidden": "true" } },
    ...cols.map((_, i) => h("span", { class: "lo-rejilla__mes", text: meses.find((m) => m.columna === i)?.texto ?? "" })),
  );
  const cuerpo = h(
    "div",
    { class: "lo-rejilla__cuerpo" },
    h("div", { class: "lo-rejilla__dias", attrs: { "aria-hidden": "true" } }, ...FILAS.map((f) => h("span", { text: f }))),
    ...cols.map((col) =>
      h(
        "div",
        { class: "lo-rejilla__col" },
        ...col.map((d) => {
          if (d === null) return h("span", { class: "lo-celda lo-celda--vacia" });
          const { clase, texto } = pintor(d);
          return h("span", { class: clase, title: texto, attrs: { "data-dia": d.day } });
        }),
      ),
    ),
  );
  const scroll = h("div", { class: "lo-rejilla__scroll" }, cabecera, cuerpo);
  // Lo más reciente queda a la vista, como en GitHub.
  requestAnimationFrame(() => {
    scroll.scrollLeft = scroll.scrollWidth;
  });
  return h("div", { class: "lo-rejilla", role: "img", attrs: { "data-grafico": id, "aria-label": resumen } }, scroll, h("p", { class: "lo-muted", text: resumen }));
}

const dias = (n: number): string => (n === 1 ? "1 día" : `${n} días`);

function resumenes(c: Constancy): { tareas: string; gimnasio: string } {
  const t = rachas(c.days, (d) => d.tasks > 0);
  const g = rachas(c.days, (d) => d.gym === true);
  return {
    tareas: `${dias(t.total)} con tareas · racha ${t.actual} · mejor ${t.mejor}`,
    gimnasio: `${dias(g.total)} de gimnasio · racha ${g.actual} · mejor ${g.mejor}`,
  };
}

export function crearConstancia(refrescar: () => void): Ventana {
  const estadoHoy = h("span", { class: "lo-lead__text" });
  const tareas = h("div", { class: "lo-result" });
  const gimnasio = h("div", { class: "lo-result" });
  const win: Ventana = new Ventana("constancia", "Constancia", { rutas: ["constancia"], onOpen: () => void win.ejecutar(null, cargar) });

  async function cargar(): Promise<void> {
    const c = await acciones.constancia(DIAS);
    const r = resumenes(c);
    const hoy = c.days.at(-1);
    estadoHoy.textContent = `Hoy: ${hoy?.gym === true ? "fuiste" : hoy?.gym === false ? "no fuiste" : "sin marcar"}`;
    pintar(tareas, grafico("tareas", c.days, deTareas, r.tareas));
    pintar(gimnasio, grafico("gimnasio", c.days, deGimnasio, r.gimnasio));
  }

  const marcar = (fue: boolean) => async () => {
    await acciones.gimnasio(fue);
    win.aviso(`Gimnasio de hoy: ${fue ? "sí" : "no"}.`, "ok");
    refrescar();
    await cargar();
  };

  win.body.append(
    h("div", { class: "lo-lead" }, h("span", { class: "lo-lead__text", text: "¿Fuiste al gimnasio hoy?" })),
    h("div", { class: "lo-actions" }, win.boton("Sí, fui", "gimnasio", marcar(true), "primary"), win.boton("No fui", "gimnasio", marcar(false)), estadoHoy),
    seccion("Tareas completadas", tareas),
    seccion("Gimnasio", gimnasio),
    h("p", { class: "lo-muted", text: "Cuenta las tareas con fecha de completado y lo marcado como hecho en los cierres. El gimnasio solo guarda sí o no." }),
  );
  return win;
}
