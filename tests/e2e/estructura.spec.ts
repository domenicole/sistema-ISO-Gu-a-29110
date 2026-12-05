import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Estructura de la aplicación y navegación con teclado (JEA-01, RNF-07).

test.describe("sin sesión", () => {
  test("el primer Tab muestra «Saltar al contenido» y lleva al contenido", async ({ page }) => {
    await page.goto("/login");
    await page.keyboard.press("Tab");
    const saltar = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(saltar).toBeFocused();
    await expect(saltar).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#contenido")).toBeFocused();
  });
});

// Con sesión: necesita Supabase LOCAL con los datos de desarrollo (igual que auth.spec.ts).
// La URL sola no basta: el CI la define como valor ficticio sin levantar Supabase.
test.describe("con sesión", () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
  test.skip(!url.startsWith("http://127.0.0.1") || !secreta, "Requiere Supabase local");

  async function entrar(page: Page, correo: string) {
    await page.goto("/login");
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill("Local-29110");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL("/");
  }

  const nav = (page: Page) => page.getByRole("navigation", { name: "Navegación principal" });

  test("el administrador ve todas las rutas, su nombre y su rol", async ({ page }) => {
    await entrar(page, "admin@ejemplo.test");
    for (const nombre of [
      "Inicio",
      "Biblioteca",
      "Mapa de la familia",
      "Organizaciones",
      "Tablero de estado",
      "Contenido",
      "Usuarios",
    ]) {
      await expect(nav(page).getByRole("link", { name: nombre, exact: true })).toBeVisible();
    }
    await expect(nav(page).getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
    const cabecera = page.getByRole("banner");
    await expect(cabecera.getByText("Administrador de prueba")).toBeVisible();
    await expect(cabecera.getByText("Administrador", { exact: true })).toBeVisible();
    await expect(cabecera.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
  });

  // Evaluador y no consultor: auth.spec.ts desactiva al consultor durante una de sus pruebas.
  test("quien no es administrador no ve la administración", async ({ page }) => {
    await entrar(page, "evaluador@ejemplo.test");
    await expect(nav(page).getByRole("link", { name: "Biblioteca" })).toBeVisible();
    await expect(nav(page).getByText("Administración")).toHaveCount(0);
    await expect(nav(page).getByRole("link", { name: "Usuarios" })).toHaveCount(0);
  });

  test("se recorre con teclado: saltar al contenido y luego la navegación", async ({ page }) => {
    await entrar(page, "evaluador@ejemplo.test");
    // Carga completa: el recorrido con Tab empieza desde el inicio del documento.
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: /ISO-Guía 29110/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(nav(page).getByRole("link", { name: "Inicio" })).toBeFocused();
  });

  test("en móvil el menú se abre, se cierra con Escape y devuelve el foco", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await entrar(page, "evaluador@ejemplo.test");
    await expect(nav(page)).toBeHidden();

    const menu = page.getByRole("button", { name: "Menú", exact: true });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Cerrar menú" })).toBeFocused();
    await expect(nav(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(nav(page)).toBeHidden();
    await expect(menu).toBeFocused();
  });

  for (const esquema of ["light", "dark"] as const) {
    test(`el inicio no tiene violaciones de accesibilidad en modo ${esquema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await entrar(page, "admin@ejemplo.test");
      const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(resultado.violations).toEqual([]);
    });
  }
});
