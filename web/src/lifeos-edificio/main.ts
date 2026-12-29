// Entrada de index.html, la interfaz de LifeOS (ADR-0022, ADR-0023). Como el main.ts de Habblaud: primero el diccionario español
// (varios módulos llaman a tr() al cargarse), después el mundo y la interfaz. Sin sesión, la página carga
// pero no ve datos: el aviso de conexión explica cómo entrar.
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/600.css";
import "@fontsource/pixelify-sans/700.css";
import "../habblaud/ui/styles.css";
import "./edificio.css";
import { registerDictionary, setLocale } from "../habblaud/shared/i18n";
import { ES } from "../habblaud/shared/locales/es";

registerDictionary("es", ES);
setLocale("es");

/** localStorage, o null si el navegador lo bloquea (entonces la limpieza de la actividad no se recuerda). */
function almacenLocal(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function start(): Promise<void> {
  const [{ createWorld }, { LifeosStore }, { montarInterfaz }, { setCurrentArt }, { arteLifeos }] = await Promise.all([
    import("../habblaud/world/index"),
    import("./store"),
    import("./interfaz"),
    import("../habblaud/art/active"),
    import("../lifeos-arte/index"),
  ]);
  // Antes del mundo y de los avatares: los dos dibujan con el arte activo (ADR-0026).
  setCurrentArt(arteLifeos);
  const canvas = document.getElementById("world");
  const root = document.getElementById("ui");
  if (!(canvas instanceof HTMLCanvasElement) || root === null) return;
  const store = new LifeosStore({ almacen: almacenLocal() });
  const world = createWorld(canvas, store);
  montarInterfaz(root, store, world);
  store.start();
}

void start();
