import { expect, test, type Page } from "@playwright/test";

// Necesita Supabase LOCAL con los datos de desarrollo: se omite en cualquier otro caso,
// para no tocar nunca cuentas de la nube. DOM-04 lo levanta también en el CI.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
test.skip(!url.startsWith("http://127.0.0.1") || !secreta, "Requiere Supabase local");

const CLAVE = "Local-29110";

async function entrar(page: Page, correo: string, clave = CLAVE) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

// El aviso de Next también usa role="alert": se busca solo el del formulario.
const aviso = (page: Page) => page.locator("form [role=alert]");

test("una contraseña errónea muestra un mensaje y conserva el correo", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test", "incorrecta");
  await expect(aviso(page)).toHaveText("Correo o contraseña incorrectos.");
  await expect(page.getByLabel("Correo")).toHaveValue("evaluador@ejemplo.test");
});

test("inicia sesión, la conserva y la cierra", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");

  await page.goto("/login");
  await expect(page.getByText("Sesión iniciada como Evaluador de prueba")).toBeVisible();
  // Dentro de <main>: la cabecera tendrá su propio botón de cierre.
  await page.getByRole("main").getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("una cuenta desactivada no entra", async ({ page, request }) => {
  const cambiar = (activo: boolean) =>
    request.patch(`${url}/rest/v1/usuarios?correo=eq.consultor@ejemplo.test`, {
      headers: { apikey: secreta },
      data: { activo },
    });

  expect((await cambiar(false)).ok()).toBe(true);
  try {
    await entrar(page, "consultor@ejemplo.test");
    await expect(aviso(page)).toContainText("desactivada");
    await page.goto("/");
    await expect(page).toHaveURL("/login");
  } finally {
    await cambiar(true);
  }
});
