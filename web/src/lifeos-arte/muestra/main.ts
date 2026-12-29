// Entrada de arte.html (ADR-0026): pestaña de aprobación del arte nuevo. Datos inventados, sin API ni bóveda.
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/700.css";
import "../../habblaud/ui/styles.css";
import "./muestra.css";
import { registerDictionary, setLocale } from "../../habblaud/shared/i18n";
import { ES } from "../../habblaud/shared/locales/es";
import { leerVista } from "./vista";

registerDictionary("es", ES);
setLocale("es");

async function start(): Promise<void> {
  // El diccionario va antes: varios módulos del motor lo usan al cargarse.
  const { montarMuestra } = await import("./montar");
  montarMuestra(document.body, leerVista(window.location.search));
}

void start();
