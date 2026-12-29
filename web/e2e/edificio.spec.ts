import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

// Edificio (F11, ADR-0022/0023): la interfaz de LifeOS contra el backend real (bóveda temporal inventada,
// lunes 2026-11-02 07:30). Se usa LifeOS entero desde la interfaz de Habblaud y se comprueba con la API
// que cada acción persiste. Serie: cada prueba parte del estado que deja la anterior.
test.describe.configure({ mode: "serial" });

const HERE = dirname(fileURLToPath(import.meta.url));

function vigilar(page: Page): string[] {
  const problems: string[] = [];
  page.on("dialog", (d) => {
    problems.push(`diálogo inesperado: ${d.message()}`);
    void d.dismiss();
  });
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  return problems;
}

async function abrir(page: Page, boton: string, ventana: string) {
  await page.locator(`[data-boton="${boton}"]`).click();
  const win = page.locator(`dialog[data-ventana="${ventana}"]`);
  await expect(win).toBeVisible();
  return win;
}

async function api<T>(page: Page, path: string): Promise<T> {
  const r = await page.request.get(path);
  expect(r.ok()).toBe(true);
  return ((await r.json()) as { data: T }).data;
}

test("sin plan el edificio se puebla y el Jefe espera (hallazgo 1)", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  await expect(page.locator("canvas#world")).toBeVisible();
  await expect(page.locator(".ui-pill__text")).toHaveText("Conectado");
  await expect(page.locator("#ui-sidebar")).toContainText("Oficina del Jefe");
  await expect(page.locator("#ui-sidebar")).toContainText("Oficina del Coach");
  await expect(page.locator("#ui-sidebar")).toContainText("Tu espacio");
  // Sin plan, GET /api/hoy responde 409 a propósito; el navegador anota cualquier 4xx en la consola.
  expect(problems.filter((p) => !p.includes("status of 409"))).toEqual([]);
});

test("la app usa el arte propio: el propietario es el robot amarillo (ADR-0026)", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  await expect(page.locator("#ui-sidebar")).toContainText("Tu espacio");
  // El amarillo de la carcasa (#f0b429) solo existe en el robot del propietario.
  const amarillos = () => page.locator("#ui-sidebar .ui-avatar img").evaluateAll(async (imagenes) => {
    const con = await Promise.all(imagenes.map(async (el) => {
      const img = el as HTMLImageElement;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      ctx?.drawImage(img, 0, 0);
      const d = ctx?.getImageData(0, 0, c.width, c.height).data ?? [];
      for (let i = 0; i < d.length; i += 4) if (d[i] === 0xf0 && d[i + 1] === 0xb4 && d[i + 2] === 0x29) return true;
      return false;
    }));
    return con.filter(Boolean).length;
  });
  await expect.poll(amarillos).toBe(1);
  expect(problems.filter((p) => !p.includes("status of 409"))).toEqual([]);
});

test("la oficina del Jefe propone y aprueba la semana; queda aprobada en la bóveda", async ({ page }) => {
  await page.goto("/");
  const jefe = await abrir(page, "jefe", "jefe");
  await jefe.getByRole("button", { name: "Proponer la semana" }).click();
  await expect(jefe.locator(".lo-status")).toHaveText("Plan propuesto. Revísalo y apruébalo.");
  await jefe.getByRole("button", { name: "Aprobar el plan propuesto" }).click();
  await expect(jefe.locator(".lo-status")).toHaveText("Plan aprobado y publicado en las notas diarias.");
  expect((await api<{ status: string }>(page, "/api/semana")).status).toBe("aprobado");
});

test("la oficina del Coach guarda un check-in", async ({ page }) => {
  await page.goto("/");
  const coach = await abrir(page, "coach", "coach");
  await expect(coach).toContainText("plan aprobado");
  await coach.getByRole("tab", { name: "Check-in" }).click();
  await coach.getByLabel("¿Cómo vas?").selectOption("bloqueado");
  await coach.getByRole("button", { name: "Enviar check-in" }).click();
  await expect(coach.locator(".lo-status")).toHaveText("Check-in guardado.");
  expect((await api<{ checkins: number }>(page, "/api/hoy")).checkins).toBe(1);
});

test("la captura de tu espacio llega al Inbox y un título malicioso se ve como texto", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  const tareas = await abrir(page, "tareas", "tareas");
  await expect(tareas).toContainText("<img src=x onerror=alert(1)>");
  await tareas.getByPlaceholder("Escribe una idea o tarea y pulsa Capturar").fill("Idea desde el edificio");
  await tareas.getByRole("button", { name: "Capturar" }).click();
  await expect(tareas.locator(".lo-status")).toContainText("Capturado en 00-Inbox/");
  expect(problems).toEqual([]);
});

test("el cierre se ve antes de aplicarse y se confirma", async ({ page }) => {
  await page.goto("/");
  const coach = await abrir(page, "coach", "coach");
  const confirmar = coach.getByRole("button", { name: "Confirmar cierre" });
  await coach.getByRole("tab", { name: /Cierre/ }).click();
  await expect(coach.locator(".lo-task").first()).toBeVisible();
  await expect(confirmar).toBeDisabled();
  await coach.locator(".lo-task select").first().selectOption("hecha");
  await coach.getByRole("button", { name: "Ver vista previa" }).click();
  await expect(coach.locator(".lo-status")).toHaveText("Vista previa lista: nada se cambió todavía.");
  await confirmar.click();
  await expect(coach.locator(".lo-status")).toContainText("Cierre registrado");
});

test("clic en la sala del Jefe abre su oficina; las ventanas de consulta cargan datos reales", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  await page.locator("#ui-sidebar").getByText("Oficina del Jefe").first().click();
  await expect(page.locator('dialog[data-ventana="jefe"]')).toBeVisible();
  const historial = await abrir(page, "historial", "historial");
  await expect(historial).toContainText("Diario/2026-11-02.md");
  await expect(await abrir(page, "indicadores", "indicadores")).toContainText("Racha de cierres");
  await expect(await abrir(page, "calendario", "calendario")).toContainText("Google Calendar");
  await expect(await abrir(page, "agentes", "agentes")).toContainText("Núcleo");
  await expect(await abrir(page, "propuestas", "propuestas")).toContainText("No hay propuestas pendientes.");
  expect(problems).toEqual([]);
});

const VENTANAS = ["tareas", "jefe", "coach", "agentes", "propuestas", "historial", "indicadores", "calendario", "constancia"];

test("un especialista se importa, se prueba y se ejecuta desde el edificio, y su propuesta se acepta", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  const agentes = await abrir(page, "agentes", "agentes");
  for (const nombre of ["carrera", "universidad"]) {
    await agentes.getByRole("tab", { name: "Importar" }).click();
    await agentes.getByLabel("Nombre").fill(`${nombre}.yaml`);
    await agentes.getByLabel("Contenido").fill(readFileSync(resolve(HERE, `../../config/especialistas/${nombre}.yaml`), "utf-8"));
    await agentes.getByRole("button", { name: "Importar" }).click();
    await expect(agentes.locator(`[data-agente="${nombre}"]`)).toBeVisible(); // muestra la ficha recién importada
  }
  const ficha = agentes.locator("[data-agente]");
  await expect(ficha).toHaveCount(1); // una ficha cada vez
  await ficha.getByRole("button", { name: "Probar" }).click();
  await expect(ficha.locator(".lo-card__head")).toContainText("probado");
  await ficha.getByText("Ciclo de vida").click();
  await ficha.getByRole("button", { name: "Aprobar" }).click();
  await expect(ficha.locator(".lo-card__head")).toContainText("aprobado");
  await ficha.getByText("Ciclo de vida").click();
  await ficha.getByRole("button", { name: "Activar", exact: true }).click();
  await expect(ficha.locator(".lo-card__head")).toContainText("activo");
  await ficha.getByRole("button", { name: "Ejecutar" }).click();
  await expect(agentes.locator(".lo-status")).toContainText("propuestas escritas");
  await agentes.getByRole("button", { name: "Página anterior" }).click();
  await expect(agentes.locator('[data-agente="carrera"]')).toBeVisible();

  // Clic en el agente (no en la barra): solo su ficha, no la lista entera.
  await agentes.getByRole("button", { name: "Cerrar (Esc)" }).click();
  await page.locator("#ui-sidebar").getByRole("button", { name: /^Universidad, agente/ }).click();
  await expect(agentes.locator('[data-agente="universidad"]')).toBeVisible();
  await expect(agentes.locator("[data-agente]")).toHaveCount(1);

  const propuestas = await abrir(page, "propuestas", "propuestas");
  const antes = (await api<{ items: unknown[] }>(page, "/api/propuestas")).items.length;
  expect(antes).toBeGreaterThan(0);
  await propuestas.getByRole("button", { name: "Aceptar" }).first().click();
  await expect(propuestas.locator(".lo-status")).toHaveText("Propuesta aceptada.");
  expect((await api<{ items: unknown[] }>(page, "/api/propuestas")).items.length).toBe(antes - 1);
  expect(problems).toEqual([]);
});

test("el calendario muestra el mes con el plan aprobado y el detalle del día al hacer clic", async ({ page }) => {
  const problems = vigilar(page);
  await page.clock.setFixedTime(new Date("2026-11-02T07:30:00-05:00")); // el mismo «hoy» que el servidor
  await page.goto("/");
  const cal = await abrir(page, "calendario", "calendario");
  await expect(cal.locator(".lo-mes__titulo")).toHaveText("Noviembre de 2026");
  await expect(cal.locator(".lo-mes__detalle")).toContainText("lunes 2 de noviembre de 2026");
  await expect(cal.locator('[data-fecha="2026-11-02"]')).toHaveAttribute("aria-label", /bloque\(s\)/);
  // «Informe de redes» vence el 4 pero el cierre de una prueba anterior la marcó hecha: no se ve por defecto.
  const dia4 = cal.locator('[data-fecha="2026-11-04"]');
  await expect(dia4).not.toContainText("Informe de redes");
  await cal.getByText("Mostrar hechas y canceladas").click();
  await expect(dia4).toContainText("Informe de redes");

  await dia4.click();
  const detalle = cal.locator(".lo-mes__detalle");
  await expect(detalle).toContainText("miércoles 4 de noviembre de 2026");
  await expect(detalle).toContainText("plan aprobado");
  await expect(detalle).toContainText("Vencen este día (1)");
  await expect(detalle).toContainText("completada");

  await dia4.press("ArrowRight"); // el 5 vence la tarea con título malicioso: se ve como texto
  await expect(detalle).toContainText("jueves 5 de noviembre de 2026");
  await expect(detalle).toContainText("<img src=x onerror=alert(1)>");
  expect(await cal.locator(".lo-mes__detalle img").count()).toBe(0);

  // Sin permiso de escritura en Google, limpiar explica cómo conectarlo y no habilita el borrado.
  await cal.getByRole("tab", { name: "Disponibilidad" }).click();
  await cal.getByRole("button", { name: "Ver qué se borraría" }).click();
  await expect(cal.locator(".lo-status")).toContainText("conectar --escritura");
  await expect(cal.getByRole("button", { name: "Borrar de Google" })).toBeDisabled();

  const results = await new AxeBuilder({ page }).include('dialog[data-ventana="calendario"]').analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => v.id)).toEqual([]);
  expect(problems.filter((p) => !/status of (409|503)/.test(p))).toEqual([]);
});

test("«Limpiar» vacía la actividad, se recuerda en el navegador y el historial lo conserva todo", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  const filas = page.locator("#ui-feed .ui-feed__item");
  await expect(filas.first()).toBeVisible(); // las pruebas anteriores dejaron actividad real
  const limpiar = page.locator("#ui-feed").getByRole("button", { name: "Limpiar" });
  await limpiar.click();
  await expect(filas).toHaveCount(0);
  await expect(limpiar).toBeDisabled();

  // Recordado en este navegador (recargar se prueba en store.test.ts: aquí gastaría el límite de peticiones).
  const guardado = await page.evaluate(() => localStorage.getItem("lifeos:actividad:limpiada"));
  expect(JSON.parse(guardado ?? "null")).toMatchObject({ hasta: expect.any(Number), ids: expect.any(Array) });

  const historial = await abrir(page, "historial", "historial");
  await expect(historial.locator(".lo-item").first()).toBeVisible(); // el log de auditoría sigue completo
  await historial.getByRole("button", { name: "Cerrar (Esc)" }).click();

  // Replanificar escribe una revisión nueva (-r1) y queda en la auditoría: lo nuevo sí aparece. Se usa esta
  // acción porque el servidor E2E tiene el reloj fijo: repetir una acción ya hecha daría un registro idéntico.
  const jefe = await abrir(page, "jefe", "jefe");
  await jefe.getByRole("button", { name: "Replanificar desde ahora" }).click();
  await expect(jefe.locator(".lo-status")).toBeVisible();
  await expect(filas.first()).toBeVisible();
  await expect(page.locator("#ui-feed")).toContainText("Jefe");
  expect(problems).toEqual([]);
});

test("una casilla de Hoy completa y reabre una tarea; Constancia la cuenta y guarda el gimnasio", async ({ page }) => {
  const problems = vigilar(page);
  await page.goto("/");
  const coach = await abrir(page, "coach", "coach");
  const pendiente = coach.locator(".lo-hecha:not(.lo-hecha--si)").first();
  await expect(pendiente).toBeVisible();
  const titulo = (await pendiente.locator(".lo-hecha__titulo").textContent()) ?? "";
  await pendiente.locator("input[type=checkbox]").check();
  await expect(coach.locator(".lo-status")).toHaveText(`«${titulo}» completada.`);
  type T = { title: string; status: string; completed: string | null };
  const tras = (await api<T[]>(page, "/api/tareas")).find((t) => t.title === titulo);
  expect(tras).toMatchObject({ status: "completada", completed: "2026-11-02" });

  await coach.locator(".lo-hecha", { hasText: titulo }).locator("input[type=checkbox]").uncheck();
  await expect(coach.locator(".lo-status")).toHaveText(`«${titulo}» vuelve a estar pendiente.`);
  expect((await api<T[]>(page, "/api/tareas")).find((t) => t.title === titulo)?.completed).toBeNull();
  await coach.getByRole("button", { name: "Cerrar (Esc)" }).click();

  const constancia = await abrir(page, "constancia", "constancia");
  const hoyTareas = constancia.locator('[data-grafico="tareas"] [data-dia="2026-11-02"]');
  await expect(hoyTareas).toHaveAttribute("title", /tarea/); // el cierre de una prueba anterior ya completó una
  await constancia.getByRole("button", { name: "Sí, fui" }).click();
  await expect(constancia.locator(".lo-status")).toHaveText("Gimnasio de hoy: sí.");
  await expect(constancia.locator('[data-grafico="gimnasio"] [data-dia="2026-11-02"]')).toHaveClass(/lo-celda--si/);
  const dias = (await api<{ days: { day: string; gym: boolean | null }[] }>(page, "/api/constancia?dias=7")).days;
  expect(dias.at(-1)).toMatchObject({ day: "2026-11-02", gym: true });
  expect(problems).toEqual([]);
});

test("ninguna ventana ocupa demasiado: compacta y paginada", async ({ page }) => {
  await page.goto("/");
  for (const id of VENTANAS) {
    const win = await abrir(page, id, id);
    await expect(win.locator(":is(.lo-item, .lo-card, .lo-stat, .lo-empty, .lo-lead):visible").first()).toBeVisible();
    const caja = await win.boundingBox();
    expect(caja?.width, id).toBeLessThanOrEqual(420);
    expect(caja?.height, id).toBeLessThanOrEqual(480);
    await win.getByRole("button", { name: "Cerrar (Esc)" }).click();
  }
  const historial = await abrir(page, "historial", "historial");
  await expect(historial.locator(".lo-item")).toHaveCount(6);
  const primera = await historial.locator(".lo-item").first().textContent();
  await historial.getByRole("button", { name: "Página siguiente" }).click();
  expect(await historial.locator(".lo-item").first().textContent()).not.toBe(primera);
});

test("ningún control se queda con el aspecto del navegador", async ({ page }) => {
  await page.goto("/");
  for (const id of VENTANAS) {
    const win = await abrir(page, id, id);
    const sinEstilo = await win.evaluate((el) =>
      [...el.querySelectorAll<HTMLElement>("select, input, textarea, button, summary, fieldset")]
        .filter((c) => {
          const s = getComputedStyle(c);
          const nativo = c.matches('select, input[type="checkbox"]') && s.appearance !== "none";
          const bordeNativo = /outset|inset|groove/.test(s.borderTopStyle);
          return nativo || bordeNativo || (c.className === "" && c.parentElement?.className === "");
        })
        .map((c) => `${c.tagName}.${c.className}`),
    );
    expect(sinEstilo, id).toEqual([]);
  }
});

test("las ventanas del edificio no tienen problemas graves de accesibilidad", async ({ page }) => {
  await page.goto("/");
  await abrir(page, "coach", "coach");
  const results = await new AxeBuilder({ page }).include(".lo-win").include(".lo-topbar").analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
});

test("cerrar sesión deja el edificio sin datos y explica cómo volver a entrar", async ({ page }) => {
  await page.goto("/");
  const logout = page.waitForResponse((r) => r.url().endsWith("/api/logout"));
  await page.locator('[data-boton="salir"]').click();
  expect((await logout).status()).toBe(204);
  expect((await page.request.get("/api/hoy")).status()).toBe(401);
  await expect(page.locator(".ui-banner")).toContainText("No hay sesión", { timeout: 10_000 });
});
