import { expect, test, type Page } from "@playwright/test";
import { hayLocal, ORGANIZACION_SEED } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Calidad transversal (DAN-07): accesibilidad de todas las rutas (RNF-07), tiempos de la
// ficha y la lista de verificación (RNF-04) y recorrido solo con teclado. Usa los datos
// de desarrollo (supabase/seed.sql) sin modificarlos. Solo contra Supabase local.
test.skip(!hayLocal, "Requiere Supabase local");

const EVALUACION_SEED = "60000000-0000-4000-a000-000000000001";

/** Todas las rutas de CONTEXTO, sección 8, con un ejemplo para las dinámicas. */
const RUTAS = [
  "/",
  "/biblioteca",
  "/biblioteca/mapa",
  "/normas/demo-1",
  "/organizaciones",
  `/organizaciones/${ORGANIZACION_SEED}`,
  `/evaluaciones/${EVALUACION_SEED}`,
  "/tablero",
  `/tablero/${ORGANIZACION_SEED}`,
  "/admin/contenido",
  "/admin/usuarios",
];

async function entrarComoAdmin(page: Page) {
  await entrar(page, "admin@ejemplo.test");
  await expect(page).toHaveURL("/");
}

test("todas las rutas cumplen WCAG 2 A y AA en modo claro y oscuro (RNF-07)", async ({ page }) => {
  test.setTimeout(120_000);
  await entrarComoAdmin(page);
  for (const esquema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: esquema });
    for (const ruta of RUTAS) {
      await page.goto(ruta);
      await expect(page.locator("main")).toBeVisible();
      expect.soft(await violaciones(page), `${ruta} en modo ${esquema}`).toEqual([]);
    }
  }
});

test("la página de acceso y la de permiso denegado también son accesibles (RNF-07)", async ({ page }) => {
  await page.goto("/login");
  expect.soft(await violaciones(page), "/login").toEqual([]);

  await entrar(page, "consultor@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto("/admin/usuarios");
  await expect(page).toHaveURL("/sin-permiso");
  expect.soft(await violaciones(page), "/sin-permiso").toEqual([]);
});

test("la ficha y la lista de verificación cargan en menos de 2 s (RNF-04)", async ({ page }) => {
  await entrarComoAdmin(page);
  for (const [ruta, titulo] of [
    ["/normas/demo-1", /Norma de ejemplo/],
    [`/evaluaciones/${EVALUACION_SEED}`, /DEMO-1|Norma de ejemplo/],
  ] as const) {
    await page.goto(ruta); // primera visita: calienta el servidor
    const inicio = Date.now();
    await page.goto(ruta);
    await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
    expect.soft(Date.now() - inicio, `${ruta}: tiempo de carga`).toBeLessThan(2000);
  }
});

/** Pulsa Tab hasta que el foco quede en el elemento indicado. */
async function tabularHasta(page: Page, destino: ReturnType<Page["getByRole"]>, maximo = 60) {
  for (let i = 0; i < maximo; i++) {
    await page.keyboard.press("Tab");
    if (await destino.evaluate((elemento) => elemento === document.activeElement)) return;
  }
  throw new Error(`No se llegó con Tab en ${maximo} pulsaciones`);
}

test("se llega del inicio al reporte de una organización solo con el teclado (RNF-07)", async ({ page }) => {
  await entrarComoAdmin(page);
  // Carga completa: el recorrido con Tab empieza desde el inicio del documento.
  await page.goto("/");

  await tabularHasta(page, page.getByRole("link", { name: "Tablero de estado" }).first());
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/tablero");

  await tabularHasta(page, page.getByRole("link", { name: "Organización de ejemplo" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/tablero/${ORGANIZACION_SEED}`);

  // El enlace del reporte se alcanza con Tab, muestra el foco y descarga con Enter.
  const reporte = page.getByRole("link", { name: "Descargar el reporte PDF de DEMO-1" });
  await tabularHasta(page, reporte, 120);
  expect(await reporte.evaluate((enlace) => getComputedStyle(enlace).outlineStyle)).not.toBe("none");
  const descarga = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await descarga).suggestedFilename()).toMatch(/\.pdf$/);
});
