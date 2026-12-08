import { expect, test, type Page } from "@playwright/test";
import { clienteServicio, hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Administración de contenido (JEA-06: M7, RF-15, extensibilidad). Solo contra Supabase
// LOCAL. Criterio del plan: una familia nueva (ISO/IEC 25010) con una norma y sus ítems,
// creada SOLO desde la interfaz, aparece en biblioteca, mapa, ficha, lista de verificación y tablero.
// Los textos son ficticios; todo se borra al terminar.
test.skip(!hayLocal, "Requiere Supabase local");
test.describe.configure({ mode: "serial" });

const FAMILIA = "E2E ISO/IEC 25010";
const NOMBRE_FAMILIA = "Calidad del producto (prueba E2E)";
const NORMA = "E2E ISO/IEC 25010:2023";
const SLUG = "e2e-iso-iec-25010-2023"; // se genera del código
const TITULO = "Modelo de calidad de prueba";
const ORGANIZACION = `Organización E2E contenido ${Date.now()}`;
let organizacionId = "";

async function limpiar() {
  const servicio = clienteServicio();
  const { data: norma } = await servicio.from("normas").select("id").eq("slug", SLUG).maybeSingle();
  if (norma) {
    await servicio.from("evaluaciones").delete().eq("norma_id", norma.id); // borra sus respuestas
    await servicio.from("normas").delete().eq("id", norma.id);
  }
  await servicio.from("familias").delete().eq("codigo", FAMILIA);
  await servicio.from("familias").delete().eq("codigo", "E2E-REPETIDA");
  if (organizacionId) await servicio.from("organizaciones").delete().eq("id", organizacionId);
}

test.beforeAll(async () => {
  await limpiar();
  const { data, error } = await clienteServicio()
    .from("organizaciones")
    .insert({ nombre: ORGANIZACION, num_personas: 4, perfil_objetivo: "Básico" })
    .select("id")
    .single();
  if (error) throw error;
  organizacionId = data.id;
});

test.afterAll(limpiar);

async function entrarComo(page: Page, correo: string) {
  await entrar(page, correo);
  await expect(page).toHaveURL("/");
}

async function abrirNorma(page: Page) {
  await page.goto("/admin/contenido");
  await page.getByRole("link", { name: `Editar ${NORMA}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: NORMA })).toBeVisible();
}

const apartado = (page: Page) => page.getByRole("region", { name: "PC.1 · Adecuación funcional" });
const item = (page: Page, codigo: string) =>
  apartado(page).getByRole("listitem").filter({ has: page.getByText(codigo, { exact: true }) });

test("crea la familia, la norma y sus ítems solo desde la interfaz", async ({ page }) => {
  await entrarComo(page, "admin@ejemplo.test");
  await page.goto("/admin/contenido");

  const nuevaFamilia = page.locator("section", { has: page.getByRole("heading", { name: "Nueva familia" }) });
  await nuevaFamilia.getByLabel("Código").fill(FAMILIA);
  await nuevaFamilia.getByLabel("Nombre").fill(NOMBRE_FAMILIA);
  await nuevaFamilia.getByLabel("Descripción").fill("Familia registrada por la prueba E2E.");
  await nuevaFamilia.getByRole("button", { name: "Crear familia" }).click();
  await expect(nuevaFamilia.getByRole("status")).toHaveText(`Familia creada: ${FAMILIA}`);

  await page.getByRole("link", { name: `Nueva norma en ${FAMILIA}` }).click();
  await expect(page).toHaveURL(/\/admin\/contenido\/normas\/nueva\?familia=/);
  // La familia llega elegida desde el enlace.
  await expect(page.getByLabel("Familia", { exact: true })).toHaveValue(/[0-9a-f-]{36}/);
  await page.getByLabel("Código").fill(NORMA);
  await page.getByLabel("Título").fill(TITULO);
  await page.getByLabel("Edición").fill("2023");
  await page.getByLabel("Tipo", { exact: true }).fill("Modelo de calidad");
  await page.getByLabel("Propósito").fill("Propósito de la norma de prueba.");
  await page.getByLabel("Introducción").fill("Primer párrafo.\n\nSegundo párrafo.");
  await page.getByLabel("Audiencia").fill("Equipos de prueba.");
  await page.getByLabel("Contenido principal").fill("Adecuación funcional\nEficiencia de desempeño");
  await page.getByLabel("Fuentes consultadas").fill("Fuente ficticia de la prueba | https://example.com/25010");
  await page.getByRole("button", { name: "Crear norma" }).click();
  await expect(page).toHaveURL(/\/admin\/contenido\/normas\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Faltan ítems: el mínimo por norma es 5")).toBeVisible();

  const nuevoApartado = page.locator("section", { has: page.getByRole("heading", { name: "Nuevo apartado" }) });
  await nuevoApartado.getByLabel("Código").fill("PC.1");
  await nuevoApartado.getByLabel("Nombre").fill("Adecuación funcional");
  await nuevoApartado.getByRole("button", { name: "Agregar apartado" }).click();
  await expect(apartado(page)).toBeVisible();

  await apartado(page).getByText("Agregar ítem a PC.1").click();
  const nuevoItem = apartado(page).locator("details", { hasText: "Agregar ítem a PC.1" });
  for (const n of [1, 2, 3, 4, 5]) {
    await nuevoItem.getByLabel("Código").fill(`PC.1.${n}`);
    await nuevoItem.getByLabel("Orden").fill(String(n));
    await nuevoItem.getByLabel("Enunciado").fill(`Requisito de prueba ${n}`);
    await nuevoItem.getByRole("button", { name: "Agregar ítem" }).click();
    await expect(nuevoItem.getByRole("status")).toHaveText(`Ítem creado: PC.1.${n}`);
  }
  await expect(page.getByText("Cumple el mínimo de ítems")).toBeVisible();
  await expect(apartado(page).getByRole("listitem")).toHaveCount(5);
});

test("aparece en la biblioteca, el mapa y la ficha", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");

  await page.goto("/biblioteca");
  const familia = page.getByRole("region", { name: NOMBRE_FAMILIA });
  await expect(familia.getByRole("link", { name: TITULO })).toBeVisible();

  await page.goto("/biblioteca/mapa");
  await expect(page.getByRole("region", { name: NOMBRE_FAMILIA }).getByRole("group", { name: "Capítulo 1 · Modelo de calidad" })).toBeVisible();

  await page.goto(`/normas/${SLUG}`);
  await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
  await expect(page.getByRole("table", { name: "Apartados de la lista de verificación (5 ítems)" })).toBeVisible();
});

test("aparece en la lista de verificación, se puede responder y llega al tablero", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.context().addCookies([
    { name: "organizacion_activa", value: organizacionId, url: new URL(page.url()).origin },
  ]);
  await page.goto(`/normas/${SLUG}`);
  await page.getByRole("button", { name: "Evaluar" }).click();

  await expect(page).toHaveURL(/\/evaluaciones\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(NORMA);
  const opcion = page.getByRole("group", { name: "Respuesta del ítem PC.1.1" }).getByRole("button", { name: "No aplica" });
  const guardado = page.waitForResponse((respuesta) => respuesta.request().method() === "POST");
  await opcion.click();
  await guardado;
  await expect(opcion).toHaveAttribute("aria-pressed", "true");

  // Tablero (DAN-02): la norma nueva tiene su fila, con 1 «No aplica» y 4 sin responder.
  await page.goto(`/tablero/${organizacionId}`);
  const fila = page.getByRole("table", { name: "Estado por norma" }).getByRole("row").filter({ hasText: NORMA });
  const celdas = fila.getByRole("cell"); // 0 última evaluación · 1 C · 2 P · 3 NC · 4 NA · 5 S/R
  await expect(celdas.nth(4)).toHaveText("1");
  await expect(celdas.nth(5)).toHaveText("4");
});

test("no deja eliminar lo que ya se evaluó", async ({ page }) => {
  await entrarComo(page, "admin@ejemplo.test");
  page.on("dialog", (dialogo) => dialogo.accept());
  await abrirNorma(page);

  await item(page, "PC.1.1").getByRole("button", { name: "Eliminar el ítem PC.1.1" }).click();
  await expect(item(page, "PC.1.1").getByRole("alert")).toHaveText(
    "No se puede eliminar: el ítem ya fue respondido en una evaluación.",
  );
  await apartado(page).getByRole("button", { name: "Eliminar el apartado PC.1" }).click();
  await expect(apartado(page).locator("header").getByRole("alert")).toHaveText(
    "No se puede eliminar: el apartado tiene ítems respondidos en evaluaciones.",
  );
  await page.getByRole("button", { name: `Eliminar la norma ${NORMA}` }).click();
  await expect(page.getByText("No se puede eliminar: la norma ya tiene evaluaciones.")).toBeVisible();
  await expect(apartado(page).getByRole("listitem")).toHaveCount(5);

  await page.goto("/admin/contenido");
  await page.getByRole("button", { name: `Eliminar la familia ${FAMILIA}` }).click();
  await expect(page.getByText("No se puede eliminar: la familia todavía tiene normas. Elimínalas primero.")).toBeVisible();
});

test("valida los datos y avisa de códigos repetidos", async ({ page }) => {
  await entrarComo(page, "admin@ejemplo.test");
  await abrirNorma(page);

  await item(page, "PC.1.5").getByText("Editar ítem PC.1.5").click();
  const edicion = item(page, "PC.1.5").locator("form");
  await edicion.getByLabel("Código").fill("PC.1.2");
  await edicion.getByRole("button", { name: "Guardar ítem" }).click();
  await expect(edicion.getByRole("alert")).toContainText("Este apartado ya tiene un ítem con ese código.");
  await expect(edicion.getByLabel("Código")).toHaveValue("PC.1.2"); // conserva lo escrito

  // La validación del servidor no depende del navegador: un orden negativo se rechaza.
  await edicion.getByLabel("Código").fill("PC.1.5");
  await edicion.getByLabel("Orden").evaluate((campo) => campo.removeAttribute("min"));
  await edicion.getByLabel("Orden").fill("-1");
  await edicion.getByRole("button", { name: "Guardar ítem" }).click();
  await expect(edicion.getByRole("alert")).toContainText("Orden:");

  await page.goto("/admin/contenido");
  const nuevaFamilia = page.locator("section", { has: page.getByRole("heading", { name: "Nueva familia" }) });
  await nuevaFamilia.getByLabel("Código").fill(FAMILIA);
  await nuevaFamilia.getByLabel("Nombre").fill("Repetida");
  await nuevaFamilia.getByLabel("Descripción").fill("No debe crearse.");
  await nuevaFamilia.getByRole("button", { name: "Crear familia" }).click();
  await expect(nuevaFamilia.getByRole("alert")).toContainText("Ya existe una familia con ese código.");
});

test("edita y elimina un ítem sin respuestas", async ({ page }) => {
  await entrarComo(page, "admin@ejemplo.test");
  page.on("dialog", (dialogo) => dialogo.accept());
  await abrirNorma(page);

  await item(page, "PC.1.5").getByText("Editar ítem PC.1.5").click();
  const edicion = item(page, "PC.1.5").locator("form");
  await edicion.getByLabel("Enunciado").fill("Requisito editado");
  await edicion.getByRole("button", { name: "Guardar ítem" }).click();
  await expect(edicion.getByRole("status")).toHaveText("Ítem guardado.");
  await expect(item(page, "PC.1.5")).toContainText("Requisito editado");

  await item(page, "PC.1.5").getByRole("button", { name: "Eliminar el ítem PC.1.5" }).click();
  await expect(apartado(page).getByRole("listitem")).toHaveCount(4);
  await expect(page.getByText("Faltan ítems: el mínimo por norma es 5")).toBeVisible();
});

test("solo el administrador entra a la administración de contenido", async ({ page }) => {
  await entrarComo(page, "evaluador@ejemplo.test");
  await page.goto("/admin/contenido");
  await expect(page).toHaveURL("/sin-permiso");
});

test("las páginas de administración no tienen violaciones de accesibilidad", async ({ page }) => {
  await entrarComo(page, "admin@ejemplo.test");
  await page.goto("/admin/contenido");
  expect(await violaciones(page)).toEqual([]);
  await abrirNorma(page);
  expect(await violaciones(page)).toEqual([]);
  await page.goto("/admin/contenido/normas/nueva");
  expect(await violaciones(page)).toEqual([]);
});
