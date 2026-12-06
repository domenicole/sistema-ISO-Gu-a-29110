import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Biblioteca (JEA-03, M1). Necesita Supabase LOCAL con los datos de desarrollo:
// la «Norma de ejemplo» (demo-1) del seed, con 6 ítems «Ítem de ejemplo N».
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
test.skip(!url.startsWith("http://127.0.0.1") || !secreta, "Requiere Supabase local");

async function entrar(page: Page) {
  await page.goto("/login");
  // Evaluador: auth.spec.ts desactiva al consultor durante una de sus pruebas.
  await page.getByLabel("Correo").fill("evaluador@ejemplo.test");
  await page.getByLabel("Contraseña").fill("Local-29110");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/");
}

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test("el índice agrupa por tipo y cada norma abre su ficha", async ({ page }) => {
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Familia de ejemplo" })).toBeVisible();

  const indice = page.getByRole("navigation", { name: "Capítulos de DEMO" });
  await indice.getByRole("link", { name: /1\. Guías/ }).click();
  await expect(page).toHaveURL(/#demo-guias$/);
  await expect(page.getByRole("heading", { level: 3, name: /Capítulo 1 · Guías/ })).toBeVisible();

  await expect(page.getByRole("link", { name: "Norma de ejemplo" })).toHaveAttribute("href", "/normas/demo-1");
});

test("busca sin distinguir tildes ni mayúsculas, también en los ítems", async ({ page }) => {
  await page.goto("/biblioteca");
  await page.getByRole("searchbox", { name: "Buscar por palabra clave" }).fill("ITEM de EJEMPLO 4");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\?q=ITEM\+de\+EJEMPLO\+4/);
  await expect(page.getByRole("status")).toHaveText("1 norma coincide con «ITEM de EJEMPLO 4».");
  await expect(page.getByText("Ítem de ejemplo 4")).toBeVisible();
  await expect(page.getByText("Ítem de ejemplo 3")).toHaveCount(0);
});

test("una búsqueda sin resultados lo indica y permite volver al índice", async ({ page }) => {
  await page.goto("/biblioteca?q=zzzz");
  await expect(page.getByRole("status")).toHaveText("Ninguna norma coincide con «zzzz».");
  await page.getByRole("link", { name: "Ver índice completo" }).click();
  await expect(page).toHaveURL("/biblioteca");
  await expect(page.getByRole("navigation", { name: "Capítulos de DEMO" })).toBeVisible();
});

for (const ruta of ["/biblioteca", "/biblioteca?q=ejemplo"]) {
  test(`${ruta} no tiene violaciones de accesibilidad`, async ({ page }) => {
    await page.goto(ruta);
    const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(resultado.violations).toEqual([]);
  });
}
