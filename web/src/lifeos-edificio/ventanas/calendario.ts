// Ventana Calendario del edificio. Tiene tres pestañas:
// - Mes: los bloques del plan y las tareas que vencen, día a día. Clic en un día para ver su detalle.
// - Disponibilidad: lo ocupado en Google y los choques. Aquí también se limpia una semana (ADR-0024):
//   primero la vista previa y después el borrado.
// - Estado: los permisos conectados.
// Los datos salen de las rutas existentes. Lo único que escribe en Google es limpiar, solo en el
// calendario propio «Life OS».
import type { CalendarClear, CalendarStatus, PlanBlock, Task, Week } from "../../api/types";
import { h, iconButton, setText } from "../../habblaud/ui/dom";
import { ICONS } from "../../habblaud/ui/icons";
import { acciones } from "../acciones";
import { etiqueta, fila, paginar, pestanas } from "../componentes";
import { bloquear, campo, casilla, entrada, pintar, seccion, Ventana } from "../ventana";
import { dia, horas, TONO_BLOQUE } from "./formato";
import { agruparPorDia, cuadriculaMes, fechaLarga, hoyLocal, moverMes, nombreMes, semanaIso, semanasDelMes, type Celda, type DiaCalendario } from "./mes";
import { filaTarea } from "./tareas";

const CABECERA = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const OCULTAS = new Set(["completada", "cancelada"]);
const TITULOS_POR_DIA = 2;
const VACIO: DiaCalendario = { bloques: [], tareas: [] };

interface DatosMes {
  dias: Map<string, DiaCalendario>;
  estados: Map<string, Week["status"]>;
}

/** Texto para lectores de pantalla: «lunes 2 de noviembre de 2026: 3 bloques, 1 vence». */
function resumenDia(celda: Celda, d: DiaCalendario): string {
  const partes = [d.bloques.length === 0 ? null : `${d.bloques.length} bloque(s)`, d.tareas.length === 0 ? null : `${d.tareas.length} vence(n)`];
  const texto = partes.filter((p): p is string => p !== null).join(", ");
  return `${fechaLarga(celda.fecha)}: ${texto === "" ? "libre" : texto}`;
}

function celdaDia(celda: Celda, d: DiaCalendario, hoy: string, elegido: string | null): HTMLButtonElement {
  const clases = ["lo-dia", celda.delMes ? null : "lo-dia--fuera", celda.fecha === hoy ? "lo-dia--hoy" : null, celda.fecha === elegido ? "lo-dia--elegido" : null];
  const items = [
    ...d.tareas.map((t) => ({ texto: t.title, tipo: "vence" })),
    ...d.bloques.filter((b) => b.kind === "trabajo").map((b) => ({ texto: b.title, tipo: "trabajo" })),
  ];
  const resto = items.length - TITULOS_POR_DIA;
  return h(
    "button",
    {
      class: clases.filter((c): c is string => c !== null).join(" "),
      type: "button",
      tabIndex: celda.fecha === (elegido ?? hoy) ? 0 : -1,
      attrs: { "data-fecha": celda.fecha, "aria-label": resumenDia(celda, d), "aria-pressed": String(celda.fecha === elegido) },
    },
    h("span", { class: "lo-dia__num", text: String(celda.dia) }),
    ...items.slice(0, TITULOS_POR_DIA).map((i) => h("span", { class: `lo-dia__item lo-dia__item--${i.tipo}`, text: i.texto })),
    resto > 0 ? h("span", { class: "lo-dia__mas", text: `+${resto}` }) : null,
  );
}

function filaBloque(b: PlanBlock): HTMLLIElement {
  return fila({ titulo: b.title, detalle: `${b.span} · ${horas(b.minutes)}`, etiquetas: [{ texto: b.kind, tono: TONO_BLOQUE[b.kind] }] });
}

export function crearCalendario(): Ventana {
  const inicio = hoyLocal();
  const [a0, m0] = inicio.split("-").map(Number);
  let mes = { anio: a0 ?? 2026, mes: m0 ?? 1 };
  let elegido: string | null = inicio; // al abrir, el detalle de hoy ya está a la vista
  let datos: DatosMes = { dias: new Map(), estados: new Map() };
  let estadoGoogle: CalendarStatus | null = null;
  let peticion = 0;

  const titulo = h("h3", { class: "lo-mes__titulo", attrs: { "aria-live": "polite" } });
  const cuadricula = h("div", { class: "lo-mes", role: "group", attrs: { "aria-label": "Días del mes" } });
  const detalle = h("div", { class: "lo-result lo-mes__detalle" });
  const hechas = casilla("Mostrar hechas y canceladas");
  const estado = h("div", { class: "lo-result" });
  const semana = entrada("AAAA-Wnn (vacío = la actual)");
  const ocupado = h("div", { class: "lo-result" });
  const borrado = h("div", { class: "lo-result" });
  const win: Ventana = new Ventana("calendario", "Calendario", { rutas: ["semana", "tareas", "calendario"], onOpen: () => void abrir() });

  // --- Mes -----------------------------------------------------------------------------------

  function pintarMes(): void {
    const hoy = hoyLocal();
    setText(titulo, nombreMes(mes.anio, mes.mes));
    const filas = cuadriculaMes(mes.anio, mes.mes);
    pintar(
      cuadricula,
      ...CABECERA.map((d) => h("span", { class: "lo-mes__cab", text: d, attrs: { "aria-hidden": "true" } })),
      ...filas.flat().map((c) => celdaDia(c, datos.dias.get(c.fecha) ?? VACIO, hoy, elegido)),
    );
  }

  async function cargarMes(): Promise<void> {
    const mia = ++peticion;
    const semanas = semanasDelMes(mes.anio, mes.mes);
    const [planes, tareas] = await Promise.all([Promise.all(semanas.map((s) => acciones.semana(s))), acciones.tareas({})]);
    if (mia !== peticion) return; // el propietario ya cambió de mes
    const visibles = tareas.filter((t: Task) => hechas.input.checked || !OCULTAS.has(t.status));
    datos = { dias: agruparPorDia(planes.flatMap((p) => p.blocks), visibles), estados: new Map(planes.map((p) => [p.week, p.status])) };
    pintarMes();
    if (elegido !== null) pintarDetalle(elegido);
  }

  function ir(delta: number): void {
    mes = moverMes(mes.anio, mes.mes, delta);
    elegido = null;
    pintar(detalle);
    pintarMes();
    void win.ejecutar(null, cargarMes);
  }

  function irHoy(): void {
    const [a, m] = hoyLocal().split("-").map(Number);
    mes = { anio: a ?? mes.anio, mes: m ?? mes.mes };
    elegir(hoyLocal());
    void win.ejecutar(null, cargarMes);
  }

  function elegir(fecha: string): void {
    elegido = fecha;
    pintarMes();
    pintarDetalle(fecha);
    cuadricula.querySelector<HTMLButtonElement>(`[data-fecha="${fecha}"]`)?.focus();
  }

  function pintarDetalle(fecha: string): void {
    const d = datos.dias.get(fecha) ?? VACIO;
    const plan = datos.estados.get(semanaIso(fecha)) ?? null;
    const google = h("div", { class: "lo-result" });
    const verGoogle = estadoGoogle?.can_read === true
      ? win.boton("Ver ocupado en Google", "disponibilidad", async () => {
          const r = await acciones.disponibilidad(semanaIso(fecha));
          const delDia = r.busy.filter((b) => b.day === fecha);
          pintar(google, paginar(delDia, (b) => fila({ titulo: b.span, detalle: b.source, etiquetas: [{ texto: "ocupado", tono: "alerta" }] }), { porPagina: 3, vacio: "Nada ocupado en Google este día." }));
        })
      : null;
    pintar(
      detalle,
      h("div", { class: "lo-lead" }, h("span", { class: "lo-lead__text", text: fechaLarga(fecha) }), etiqueta({ texto: plan === null ? "sin plan" : `plan ${plan}`, tono: plan === "aprobado" ? "ok" : "neutro" })),
      seccion(`Bloques del plan (${d.bloques.length})`, paginar(d.bloques, filaBloque, { porPagina: 4, vacio: "Sin bloques del plan este día." })),
      seccion(`Vencen este día (${d.tareas.length})`, paginar(d.tareas, (t) => fila(filaTarea(t)), { porPagina: 3, vacio: "Nada vence este día." })),
      verGoogle === null ? null : h("div", { class: "lo-actions" }, verGoogle),
      google,
    );
  }

  /** Flechas: un día o una semana. Al salir del mes, la cuadrícula pasa al mes de destino. */
  function tecla(e: KeyboardEvent): void {
    const actual = (e.target as HTMLElement).dataset.fecha;
    const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (actual === undefined || salto === undefined) return;
    e.preventDefault();
    const d = new Date(`${actual}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + salto);
    const destino = d.toISOString().slice(0, 10);
    const [a, m] = destino.split("-").map(Number);
    if (a !== mes.anio || m !== mes.mes) {
      mes = { anio: a ?? mes.anio, mes: m ?? mes.mes };
      void win.ejecutar(null, cargarMes);
    }
    elegir(destino);
  }

  cuadricula.addEventListener("click", (e) => {
    const fecha = (e.target as HTMLElement).closest<HTMLElement>("[data-fecha]")?.dataset.fecha;
    if (fecha === undefined) return;
    elegir(fecha);
    // Con el ratón, el detalle queda a la vista; con el teclado el foco sigue en la cuadrícula.
    detalle.scrollIntoView?.({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  cuadricula.addEventListener("keydown", tecla);
  hechas.input.addEventListener("change", () => void win.ejecutar(null, cargarMes));

  const navegar = h(
    "div",
    { class: "lo-row lo-mes__nav" },
    iconButton(ICONS.chevronLeft, "Mes anterior", () => ir(-1), "ui-icon-btn--sm"),
    titulo,
    iconButton(ICONS.chevronRight, "Mes siguiente", () => ir(1), "ui-icon-btn--sm"),
    h("button", { class: "ui-btn ui-btn--sm", type: "button", text: "Hoy", on: { click: irHoy } }),
    hechas.el,
  );

  // --- Estado ----------------------------------------------------------------------------------

  async function cargarEstado(): Promise<void> {
    const c = await acciones.calendario();
    estadoGoogle = c;
    pintar(
      estado,
      h("p", { class: "lo-lead", text: c.configured ? (c.can_read ? "Google Calendar conectado para lectura." : "Configurado, pero sin permiso de lectura.") : "Google Calendar no está configurado." }),
      paginar(c.grants, (g) => fila({ titulo: g.grant, etiquetas: [{ texto: g.connected ? "conectado" : "no conectado", tono: g.connected ? "ok" : "neutro" }], ...(g.problem === null ? {} : { detalle: g.problem }) })),
      c.problem === null ? null : h("p", { class: "lo-muted", text: c.problem }),
      h("p", { class: "lo-muted", text: "Conectar, publicar y revocar se hacen en la CLI (lifeos-calendario), por seguridad. Limpiar una semana también se puede hacer aquí, en Disponibilidad." }),
    );
  }

  // --- Disponibilidad y limpiar una semana -------------------------------------------------------

  const consultar = win.boton("Consultar", "disponibilidad", async () => {
    const d = await acciones.disponibilidad(semana.value);
    pintar(
      ocupado,
      h("div", { class: "lo-lead" }, h("span", { class: "lo-lead__text", text: `Semana ${d.week}` }), etiqueta({ texto: d.plan_status ?? "sin plan" })),
      paginar(d.clashes, (c) => fila({ titulo: c.block.title, detalle: `${dia(c.block.day)} ${c.block.span} choca con ${c.busy.span}`, etiquetas: [{ texto: "choque", tono: "error" }] }), { porPagina: 2, vacio: "Sin choques." }),
      paginar(d.busy, (b) => fila({ titulo: `${dia(b.day)} · ${b.span}`, detalle: b.source, etiquetas: [{ texto: `confianza ${b.confidence}` }] }), { porPagina: 4, vacio: "Nada ocupado." }),
    );
  });

  // El borrado solo se habilita tras ver la lista de esa misma semana; cambiar la semana lo vuelve a bloquear.
  let revisada: string | null = null;
  const previa = win.boton("Ver qué se borraría", "limpiezaPrevia", async () => {
    const r = await acciones.limpiezaPrevia(semana.value);
    pintarBorrado(r, "Se borrarían de tu calendario «Life OS»:");
    revisada = r.events.length === 0 ? null : semana.value;
    bloquear(borrar, revisada === null);
  });
  const borrar = win.boton("Borrar de Google", "limpiar", async () => {
    if (revisada === null) return;
    const r = await acciones.limpiar(revisada);
    revisada = null;
    bloquear(borrar, true);
    pintarBorrado({ ...r, events: [] }, "");
    win.aviso(`Borrado(s) ${r.deleted ?? 0} evento(s) de Life OS de ${r.week}. Puedes volver a publicar con la CLI.`, "ok");
  }, "danger");
  bloquear(borrar, true);
  semana.addEventListener("input", () => {
    revisada = null;
    bloquear(borrar, true);
  });

  function pintarBorrado(r: CalendarClear, encabezado: string): void {
    pintar(
      borrado,
      encabezado === "" ? null : h("p", { class: "lo-muted", text: `${encabezado} semana ${r.week}` }),
      paginar(r.events, (e) => fila({ titulo: e.title, detalle: `${dia(e.day)} ${e.span}`, etiquetas: [{ texto: "se borra", tono: "error" }] }), { porPagina: 4, vacio: `No hay eventos de Life OS publicados para ${r.week}.` }),
    );
  }

  async function abrir(): Promise<void> {
    pintarMes();
    if (elegido !== null) pintarDetalle(elegido);
    await win.ejecutar(null, async () => {
      await Promise.all([cargarMes(), cargarEstado()]);
    });
  }

  const tabs = pestanas("calendario", [
    { id: "mes", label: "Mes", panel: [navegar, cuadricula, detalle] },
    {
      id: "disponibilidad",
      label: "Disponibilidad",
      panel: [
        h("div", { class: "lo-row" }, campo("Semana", semana), consultar),
        ocupado,
        seccion("Limpiar la semana en Google", h("p", { class: "lo-muted", text: "Borra solo los eventos que Life OS publicó en su calendario propio para esa semana. Tus otros calendarios no se tocan." }), h("div", { class: "lo-actions" }, previa, borrar), borrado),
      ],
    },
    { id: "estado", label: "Estado", panel: [estado] },
  ]);
  win.body.append(tabs.el);
  return win;
}
