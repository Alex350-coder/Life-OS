import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Muestra del arte nuevo (ADR-0026): datos inventados, sin una sola petición a la API.
function vigilar(page: Page): { problemas: string[]; api: string[] } {
  const problemas: string[] = [];
  const api: string[] = [];
  page.on("console", (m) => {
    // Este aviso lo causa la propia prueba al leer el lienzo varias veces (colores()).
    if (m.text().includes("willReadFrequently")) return;
    if (m.type() === "error" || m.type() === "warning") problemas.push(m.text());
  });
  page.on("pageerror", (e) => problemas.push(e.message));
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api")) api.push(r.url());
  });
  return { problemas, api };
}

/** Cuántos colores distintos hay en una muestra del lienzo: un lienzo vacío tendría uno. */
async function colores(page: Page): Promise<number> {
  return page.locator("canvas#world").evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? new Uint8ClampedArray();
    const vistos = new Set<number>();
    for (let i = 0; i < d.length; i += 4 * 97) vistos.add(((d[i] ?? 0) << 16) | ((d[i + 1] ?? 0) << 8) | (d[i + 2] ?? 0));
    return vistos.size;
  });
}

for (const arte of ["nuevo", "actual"]) {
  test(`el edificio de muestra se dibuja con el arte ${arte} y sin API`, async ({ page }) => {
    const { problemas, api } = vigilar(page);
    await page.goto(`/arte.html?vista=edificio&arte=${arte}`);
    await expect.poll(() => colores(page)).toBeGreaterThan(100);
    expect(problemas).toEqual([]);
    expect(api).toEqual([]);
  });

  test(`la galería enseña todas las piezas del arte ${arte}`, async ({ page }) => {
    const { problemas, api } = vigilar(page);
    await page.goto(`/arte.html?vista=galeria&arte=${arte}`);
    await expect(page.locator("#ar-muebles + .ar-rejilla > figure")).toHaveCount(46);
    await expect(page.locator("#ar-poses + .ar-rejilla > figure")).toHaveCount(20);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    expect(problemas).toEqual([]);
    expect(api).toEqual([]);
  });
}

test("se cambia entre el arte nuevo y el actual con los botones", async ({ page }) => {
  await page.goto("/arte.html");
  await expect(page.locator("body")).toHaveAttribute("data-arte", "nuevo");
  await page.getByRole("navigation", { name: "Arte" }).getByRole("link", { name: "Actual" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-arte", "actual");
  await page.getByRole("navigation", { name: "Vista" }).getByRole("link", { name: "Galería" }).click();
  await expect(page).toHaveURL(/vista=galeria&arte=actual/);
});
