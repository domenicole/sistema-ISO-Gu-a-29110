import { expect, test, type Page } from "@playwright/test";
import {
  ADMIN_SEED,
  administradoresActivos,
  borrarCuentas,
  CLAVE,
  hayLocal,
  restaurarAdmin,
} from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Administración de usuarios (DOM-05, M7). Solo contra Supabase local.
test.skip(!hayLocal, "Requiere Supabase local");
// En serie: mientras exista un segundo administrador, el otro caso no sería válido.
test.describe.configure({ mode: "serial" });

const creadas: string[] = [];
const correoNuevo = (quien: string) => `e2e-${quien}-${Date.now()}@ejemplo.test`;

test.afterAll(async () => {
  await restaurarAdmin();
  await borrarCuentas(...creadas);
});

async function entrarAUsuarios(page: Page, correo = "admin@ejemplo.test") {
  await entrar(page, correo);
  await expect(page).toHaveURL("/");
  await page.goto("/admin/usuarios");
  await expect(page.getByRole("heading", { level: 1, name: "Usuarios" })).toBeVisible();
}

const formulario = (page: Page) =>
  page.locator("form", { has: page.getByRole("button", { name: "Crear cuenta" }) });

async function crear(page: Page, nombre: string, correo: string, rol: string) {
  creadas.push(correo);
  const alta = formulario(page);
  await alta.getByLabel("Nombre").fill(nombre);
  await alta.getByLabel("Correo").fill(correo);
  await alta.getByLabel("Contraseña inicial").fill(CLAVE);
  await alta.getByLabel("Rol").selectOption(rol);
  await alta.getByRole("button", { name: "Crear cuenta" }).click();
}

const fila = (page: Page, correo: string) => page.getByRole("row").filter({ hasText: correo });

test("quien no es administrador no entra", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto("/admin/usuarios");
  await expect(page).toHaveURL("/sin-permiso");
});

test("el administrador crea una cuenta, cambia su rol y la desactiva", async ({ page, browser }) => {
  const correo = correoNuevo("cuenta");
  const nombre = `Persona ${Date.now()}`;
  await entrarAUsuarios(page);

  await crear(page, nombre, correo, "evaluador");
  await expect(page.getByRole("status").filter({ hasText: correo })).toBeVisible();
  const rol = page.getByRole("combobox", { name: `Rol de ${nombre}` });
  await expect(rol).toHaveValue("evaluador");
  await expect(fila(page, correo)).toContainText("Activa");
  await expect(page.getByLabel("Nombre")).toHaveValue("");

  // Repetir el correo avisa y no borra lo escrito.
  await crear(page, "Repetida", correo, "administrador");
  await expect(page.getByRole("main").getByRole("alert").filter({ hasText: "Ya existe" })).toBeVisible();
  await expect(page.getByLabel("Nombre")).toHaveValue("Repetida");
  await expect(formulario(page).getByLabel("Rol")).toHaveValue("administrador");

  await rol.selectOption("consultor");
  await page.getByRole("button", { name: `Guardar rol de ${nombre}` }).click();
  await expect(page.getByRole("button", { name: `Guardar rol de ${nombre}` })).toBeEnabled();
  await page.reload();
  await expect(rol).toHaveValue("consultor");

  await page.getByRole("button", { name: `Desactivar a ${nombre}` }).click();
  await expect(fila(page, correo)).toContainText("Desactivada");

  const otra = await (await browser.newContext()).newPage();
  await entrar(otra, correo);
  await expect(otra.locator("form [role=alert]")).toContainText("desactivada");

  await page.getByRole("button", { name: `Activar a ${nombre}` }).click();
  await expect(page.getByRole("button", { name: `Desactivar a ${nombre}` })).toBeVisible();
  await entrar(otra, correo);
  await expect(otra).toHaveURL("/");
  await otra.context().close();
});

test("el único administrador no puede quitarse el rol ni desactivarse", async ({ page }) => {
  // Con otros administradores activos esta prueba quitaría el rol a la cuenta de desarrollo.
  expect(await administradoresActivos(), "ejecuta npm run db:reset").toEqual([ADMIN_SEED]);

  await entrarAUsuarios(page);
  const propia = fila(page, "admin@ejemplo.test");
  const rol = propia.getByRole("combobox");

  await rol.selectOption("consultor");
  await propia.getByRole("button", { name: /Guardar rol/ }).click();
  await expect(propia.getByRole("alert")).toContainText("al menos un administrador activo");
  await expect(rol).toHaveValue("administrador");

  await propia.getByRole("button", { name: /Desactivar/ }).click();
  await expect(propia.getByRole("alert")).toContainText("al menos un administrador activo");
  await expect(propia).toContainText("Activa");
});

test("si hay otro administrador, puede dejar de serlo y pierde el acceso", async ({ page }) => {
  const correo = correoNuevo("admin");
  const nombre = `Segunda ${Date.now()}`;
  await entrarAUsuarios(page);
  await crear(page, nombre, correo, "administrador");
  await expect(fila(page, correo)).toBeVisible();

  await page.context().clearCookies();
  await entrarAUsuarios(page, correo);
  await page.getByRole("combobox", { name: `Rol de ${nombre}` }).selectOption("consultor");
  await page.getByRole("button", { name: `Guardar rol de ${nombre}` }).click();
  await expect(page).toHaveURL("/sin-permiso");
});

for (const esquema of ["light", "dark"] as const) {
  test(`la página no tiene violaciones de accesibilidad en modo ${esquema}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: esquema });
    await entrarAUsuarios(page);
    expect(await violaciones(page)).toEqual([]);
  });
}
