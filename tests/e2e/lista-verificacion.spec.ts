import { expect, test, type Page } from "@playwright/test";
import { clienteServicio, hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Lista de verificación (SAR-03: M4, RNF-01, RNF-02). Solo contra Supabase local: usa
// la norma DEMO-1 del seed con una organización propia, que se borra al terminar.
test.skip(!hayLocal, "Requiere Supabase local");
// En serie: la primera prueba crea la evaluación que reutilizan las demás.
test.describe.configure({ mode: "serial" });

const NOMBRE = `Organización E2E lista ${Date.now()}`;
let organizacionId = "";

test.beforeAll(async () => {
  const { data, error } = await clienteServicio()
    .from("organizaciones")
    .insert({ nombre: NOMBRE, num_personas: 3, perfil_objetivo: "Básico" })
    .select("id")
    .single();
  if (error) throw error;
  organizacionId = data.id;
});

test.afterAll(async () => {
  const servicio = clienteServicio();
  // Borrar las evaluaciones borra también sus respuestas.
  await servicio.from("evaluaciones").delete().eq("organizacion_id", organizacionId);
  await servicio.from("organizaciones").delete().eq("id", organizacionId);
});

async function entrarComo(page: Page, correo: string) {
  await entrar(page, correo);
  await expect(page).toHaveURL("/");
}

const opciones = (page: Page, codigo: string) => page.getByRole("group", { name: `Respuesta del ítem ${codigo}` });

test("sin organización activa, «Evaluar» pide elegirla y sigue a la lista", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto("/normas/demo-1");
  await page.getByRole("button", { name: "Evaluar" }).click();

  await expect(page).toHaveURL("/organizaciones?norma=demo-1");
  await expect(page.getByRole("status").filter({ hasText: "Para evaluar DEMO-1" })).toBeVisible();
  await page.getByLabel("Organización activa").selectOption({ label: NOMBRE });
  await page.getByRole("button", { name: "Usar y evaluar" }).click();

  await expect(page).toHaveURL(/\/evaluaciones\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("DEMO-1");
  await expect(page.getByRole("heading", { level: 2, name: "Gestión de ejemplo" })).toBeVisible();
});

test("desde la ficha se marca un ítem en 2 clics y sigue marcado al recargar", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.context().addCookies([
    { name: "organizacion_activa", value: organizacionId, url: new URL(page.url()).origin },
  ]);
  await page.goto("/normas/demo-1");

  // Clic 1: Evaluar. Reutiliza la evaluación abierta de la prueba anterior.
  await page.getByRole("button", { name: "Evaluar" }).click();
  await expect(page).toHaveURL(/\/evaluaciones\/[0-9a-f-]{36}$/);

  // Clic 2: la opción. Se guarda sin otro botón.
  const noAplica = opciones(page, "A.1.1").getByRole("button", { name: "No aplica" });
  const guardado = page.waitForResponse((respuesta) => respuesta.request().method() === "POST");
  await noAplica.click();
  await guardado;
  await expect(noAplica).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(opciones(page, "A.1.1").getByRole("button", { name: "No aplica" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("1 de 6 ítems respondidos")).toBeVisible();
  expect(await violaciones(page)).toEqual([]);
});

test("el consultor ve las respuestas sin poder marcarlas", async ({ page }) => {
  const { data } = await clienteServicio()
    .from("evaluaciones")
    .select("id")
    .eq("organizacion_id", organizacionId)
    .single();
  await entrarComo(page, "consultor@ejemplo.test");
  await page.goto(`/evaluaciones/${data!.id}`);

  await expect(page.getByRole("heading", { level: 1 })).toContainText("DEMO-1");
  await expect(page.getByRole("button", { name: "Cumple", exact: true })).toHaveCount(0);
  await expect(page.getByText("No aplica")).toBeVisible();
});
