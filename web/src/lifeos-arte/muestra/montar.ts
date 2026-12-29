// Monta la barra y la vista elegida de la muestra.
import { currentArt, setCurrentArt } from "../../habblaud/art/active";
import { h } from "../../habblaud/ui/dom";
import { createWorld } from "../../habblaud/world/index";
import { arteLifeos } from "../index";
import { FuenteDeMuestra } from "./fuente";
import { crearGaleria } from "./galeria";
import { enlace, type Vista } from "./vista";

const FOTOGRAMA_MS = 60;
const ALTO_BARRA = 56;

function opcion(v: Vista, texto: string, cambio: Partial<Vista>): HTMLElement {
  const activa = Object.entries(cambio).every(([k, valor]) => v[k as keyof Vista] === valor);
  return h("a", { class: "ar-opcion", text: texto, attrs: { href: enlace(v, cambio), ...(activa ? { "aria-current": "true" } : {}) } });
}

function grupo(nombre: string, ...opciones: HTMLElement[]): HTMLElement {
  return h("nav", { class: "ar-grupo", attrs: { "aria-label": nombre } }, ...opciones);
}

function barra(v: Vista): HTMLElement {
  return h("header", { class: "ar-barra" },
    h("h1", { text: "Muestra de arte" }),
    grupo("Vista", opcion(v, "Edificio", { vista: "edificio" }), opcion(v, "Galería", { vista: "galeria" })),
    grupo("Arte", opcion(v, "Nuevo", { arte: "nuevo" }), opcion(v, "Actual", { arte: "actual" })),
    ...(v.vista === "edificio" ? [grupo("Luz", opcion(v, "Día", { luz: "dia" }), opcion(v, "Noche", { luz: "noche" }))] : []),
    h("p", { class: "ar-nota", text: "Datos inventados: no lee ni cambia tu bóveda." }),
  );
}

function montarEdificio(raiz: HTMLElement, v: Vista): void {
  const canvas = h("canvas", { class: "ar-mundo", attrs: { id: "world", role: "img", "aria-label": "Edificio de ejemplo" } });
  raiz.append(canvas);
  const fuente = new FuenteDeMuestra();
  const mundo = createWorld(canvas, fuente);
  mundo.setOptions({ daylight: v.luz === "noche" ? "night" : "day", theme: "none", liveliness: "lively" });
  mundo.setViewInsets?.({ top: ALTO_BARRA });
  fuente.start();
}

function montarGaleria(raiz: HTMLElement): void {
  const { el, pintar } = crearGaleria(currentArt());
  raiz.append(el);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  setInterval(() => {
    if (!document.hidden) pintar(performance.now());
  }, FOTOGRAMA_MS);
}

export function montarMuestra(raiz: HTMLElement, v: Vista): void {
  setCurrentArt(v.arte === "nuevo" ? arteLifeos : null);
  raiz.dataset["arte"] = v.arte;
  raiz.append(barra(v));
  if (v.vista === "galeria") montarGaleria(raiz);
  else montarEdificio(raiz, v);
}
