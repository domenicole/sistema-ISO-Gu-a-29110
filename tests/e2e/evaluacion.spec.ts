import { expect, test, type Page } from "@playwright/test";
import { clienteServicio, hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Flujo completo de evaluación (SAR-07: M4, RF-05 a RF-10, RF-14, RNF-01, RNF-02, RNF-04,
// RNF-07): registrar la organización, evaluar desde la ficha con el porcentaje recalculado
// en cada clic, adjuntar evidencia, cerrar y empezar la siguiente. Solo contra Supabase local: usa la norma DEMO-1 del seed con una
// organización propia, que se borra al terminar.
test.skip(!hayLocal, "Requiere Supabase local");
// En serie: cada prueba sigue con la evaluación que dejó la anterior.
test.describe.configure({ mode: "serial" });

const NOMBRE = `Organización E2E flujo ${Date.now()}`;
let organizacionId = "";
let evaluacionId = "";
let siguienteId = "";

test.afterAll(async () => {
  const servicio = clienteServicio();
  const { data } = await servicio.from("organizaciones").select("id").eq("nombre", NOMBRE);
  for (const { id } of data ?? []) {
    // Borrar las evaluaciones, aunque estén cerradas, borra también respuestas y evidencias.
    await servicio.from("evaluaciones").delete().eq("organizacion_id", id);
    await servicio.from("organizaciones").delete().eq("id", id);
  }
});

async function entrarComo(page: Page, correo: string) {
  await entrar(page, correo);
  await expect(page).toHaveURL("/");
}

const opciones = (page: Page, codigo: string) => page.getByRole("group", { name: `Respuesta del ítem ${codigo}` });

/** Pulsa una opción y espera a que la Server Action la guarde. */
async function marcar(page: Page, codigo: string, opcion: string) {
  const boton = opciones(page, codigo).getByRole("button", { name: opcion, exact: true });
  const guardado = page.waitForResponse((respuesta) => respuesta.request().method() === "POST");
  await boton.click();
  await guardado;
  await expect(boton).toHaveAttribute("aria-pressed", "true");
}

test("registra la organización y desde la ficha marca un ítem en 2 clics", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto("/organizaciones");
  await page.getByLabel("Nombre").fill(NOMBRE);
  await page.getByLabel("Número de personas").fill("6");
  await page.getByLabel("Perfil objetivo").fill("Básico");
  await page.getByRole("button", { name: "Registrar organización" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Organización registrada: ${NOMBRE}.` })).toBeVisible();

  await page.getByLabel("Organización activa").selectOption({ label: NOMBRE });
  await page.getByRole("button", { name: "Usar como activa" }).click();
  await expect(page.getByRole("row", { name: new RegExp(NOMBRE) }).getByText("Activa")).toBeVisible();

  // Clic 1: Evaluar en la ficha. Clic 2: la opción, que se guarda sin otro botón (RNF-01).
  await page.goto("/normas/demo-1");
  await page.getByRole("button", { name: "Evaluar" }).click();
  await expect(page).toHaveURL(/\/evaluaciones\/[0-9a-f-]{36}$/);
  await marcar(page, "A.1.1", "Cumple");
  // El porcentaje se recalcula al guardar: 1 C de 6 ítems = 16,67 % (RF-09).
  await expect(page.getByText("Cumplimiento: 16,67 %")).toBeVisible();

  evaluacionId = page.url().split("/").at(-1)!;
  const { data } = await clienteServicio().from("evaluaciones").select("organizacion_id").eq("id", evaluacionId).single();
  organizacionId = data!.organizacion_id;
});

test("marca los cuatro valores y siguen marcados al recargar (RF-07, RNF-02)", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await marcar(page, "A.1.2", "Cumple parcialmente");
  await marcar(page, "A.1.3", "No cumple");
  await marcar(page, "A.2.1", "No aplica");

  await page.reload();
  for (const [codigo, opcion] of [
    ["A.1.1", "Cumple"],
    ["A.1.2", "Cumple parcialmente"],
    ["A.1.3", "No cumple"],
    ["A.2.1", "No aplica"],
  ]) {
    await expect(opciones(page, codigo).getByRole("button", { name: opcion, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await expect(page.getByText("4 de 6 ítems respondidos")).toBeVisible();
  // C, P, NC, NA y 2 sin responder: (1 + 0,5) / (6 − 1) = 30 %, «En inicio» (RF-09, RF-10).
  await expect(page.getByText("Cumplimiento: 30 %")).toBeVisible();
  await expect(page.getByText("En inicio", { exact: true })).toBeVisible();
});

test("una evidencia por enlace quita el aviso de «Cumple» sin evidencia (RF-08)", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await expect(page.getByText("1 «Cumple» sin evidencia")).toBeVisible();

  const detalle = page.locator("details", { hasText: "Detalle y evidencias de A.1.1" });
  await detalle.getByText("Detalle y evidencias de A.1.1").click();
  await detalle.getByLabel("Enlace", { exact: true }).fill("https://example.com/acta-e2e");
  await detalle.getByLabel("Descripción del enlace").fill("Acta E2E");
  await detalle.getByRole("button", { name: "Agregar enlace" }).click();
  await expect(page.getByRole("link", { name: /Acta E2E/ })).toBeVisible();
  await expect(page.getByText("«Cumple» sin evidencia")).toHaveCount(0);
});

test("la lista carga en menos de 2 s y es accesible (RNF-04, RNF-07)", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto(`/evaluaciones/${evaluacionId}`); // primera visita: calienta el servidor
  const inicio = Date.now();
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(Date.now() - inicio).toBeLessThan(2000);
  expect(await violaciones(page)).toEqual([]);

  await page.goto(`/organizaciones/${organizacionId}`);
  await expect(page.getByRole("heading", { level: 2, name: "Historial de evaluaciones" })).toBeVisible();
  expect(await violaciones(page)).toEqual([]);
});

test("al cerrarla queda de solo lectura y aparece cerrada en el historial (RF-14)", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  page.once("dialog", (dialogo) => dialogo.accept());
  await page.getByRole("button", { name: "Cerrar evaluación" }).click();

  await expect(page.getByRole("button", { name: "Nueva evaluación desde esta" })).toBeVisible();
  await expect(page.getByText("Cerrada", { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: /^Respuesta del ítem/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cerrar evaluación" })).toHaveCount(0);

  // Conserva el porcentaje y el estado calculados al cerrarla.
  await expect(page.getByText("Cumplimiento: 30 %")).toBeVisible();

  await page.goto(`/organizaciones/${organizacionId}`);
  const cerrada = page
    .getByRole("table", { name: "DEMO-1 · Norma de ejemplo" })
    .getByRole("row")
    .filter({ hasText: "Cerrada" });
  await expect(cerrada).toContainText("30 %");
  await expect(cerrada).toContainText("En inicio");
});

test("la siguiente evaluación parte de las respuestas de la cerrada, sin sus evidencias", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await page.getByRole("button", { name: "Nueva evaluación desde esta" }).click();
  await expect(page).not.toHaveURL(new RegExp(evaluacionId));
  await expect(page).toHaveURL(/\/evaluaciones\/[0-9a-f-]{36}$/);
  siguienteId = page.url().split("/").at(-1)!;

  await expect(page.getByText("4 de 6 ítems respondidos")).toBeVisible();
  await expect(page.getByText("Cumplimiento: 30 %")).toBeVisible();
  await expect(
    opciones(page, "A.1.2").getByRole("button", { name: "Cumple parcialmente", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 «Cumple» sin evidencia")).toBeVisible();

  // Pedirla otra vez no duplica: lleva a la que ya está abierta.
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await page.getByRole("button", { name: "Nueva evaluación desde esta" }).click();
  await expect(page).toHaveURL(`/evaluaciones/${siguienteId}`);

  await page.goto(`/organizaciones/${organizacionId}`);
  const historial = page.getByRole("table", { name: "DEMO-1 · Norma de ejemplo" });
  await expect(historial.getByRole("row")).toHaveCount(3); // encabezado + 2 evaluaciones
  await expect(historial.getByText("Abierta")).toBeVisible();
});

test("el consultor consulta el historial sin poder cerrar ni modificar", async ({ page }) => {
  await entrarComo(page, "consultor@ejemplo.test");
  await page.goto(`/organizaciones/${organizacionId}`);
  await expect(page.getByRole("table", { name: "DEMO-1 · Norma de ejemplo" }).getByRole("row")).toHaveCount(3);

  for (const id of [evaluacionId, siguienteId]) {
    await page.goto(`/evaluaciones/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("DEMO-1");
    await expect(page.getByRole("group", { name: /^Respuesta del ítem/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cerrar evaluación" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Nueva evaluación desde esta" })).toHaveCount(0);
  }
});
