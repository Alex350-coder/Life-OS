// Qué enseña la muestra. Va en la URL (?vista=galeria|edificio&arte=nuevo|actual&luz=dia|noche) para poder comparar
// y recargar sin perder el sitio. El arte se elige antes de crear el mundo, así que cambiarlo recarga la página.
export interface Vista {
  vista: "edificio" | "galeria";
  arte: "nuevo" | "actual";
  luz: "dia" | "noche";
}

export function leerVista(search: string): Vista {
  const p = new URLSearchParams(search);
  return {
    vista: p.get("vista") === "galeria" ? "galeria" : "edificio",
    arte: p.get("arte") === "actual" ? "actual" : "nuevo",
    luz: p.get("luz") === "noche" ? "noche" : "dia",
  };
}

export function enlace(v: Vista, cambio: Partial<Vista>): string {
  return `?${new URLSearchParams({ ...v, ...cambio }).toString()}`;
}
