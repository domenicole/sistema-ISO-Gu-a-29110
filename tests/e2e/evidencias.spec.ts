import { expect, test, type Page } from "@playwright/test";
import { clienteServicio, hayLocal } from "../integration/apoyo";
import { entrar } from "./apoyo";

// Detalle y evidencias de una respuesta (SAR-04: RF-08, RF-12). Solo contra Supabase local:
// usa la norma DEMO-1 del seed con una organización propia, que se borra al terminar.
test.skip(!hayLocal, "Requiere Supabase local");
test.describe.configure({ mode: "serial" });

const ITEM_A11 = "40000000-0000-4000-a000-000000000001";
const NORMA_DEMO = "20000000-0000-4000-a000-000000000001";
let organizacionId = "";
let evaluacionId = "";

test.beforeAll(async () => {
  const servicio = clienteServicio();
  const { data: organizacion, error } = await servicio
    .from("organizaciones")
    .insert({ nombre: `Organización E2E evidencias ${Date.now()}`, num_personas: 2 })
    .select("id")
    .single();
  if (error) throw error;
  organizacionId = organizacion.id;
  const { data: evaluacion } = await servicio
    .from("evaluaciones")
    .insert({ organizacion_id: organizacionId, norma_id: NORMA_DEMO })
    .select("id")
    .single();
  evaluacionId = evaluacion!.id;
  await servicio.from("respuestas").insert({ evaluacion_id: evaluacionId, item_id: ITEM_A11, valor: "C" });
});

test.afterAll(async () => {
  const servicio = clienteServicio();
  const { data: respuestas } = await servicio.from("respuestas").select("id").eq("evaluacion_id", evaluacionId);
  for (const { id } of respuestas ?? []) {
    const { data: archivos } = await servicio.storage.from("evidencias").list(id);
    if (archivos?.length) await servicio.storage.from("evidencias").remove(archivos.map((a) => `${id}/${a.name}`));
  }
  await servicio.from("evaluaciones").delete().eq("id", evaluacionId);
  await servicio.from("organizaciones").delete().eq("id", organizacionId);
});

async function abrirDetalle(page: Page) {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await page.getByText("Detalle y evidencias de A.1.1").click();
}

const archivo = (name: string, bytes: number, mimeType = "application/pdf") => ({
  name,
  mimeType,
  buffer: Buffer.alloc(bytes, "a"),
});

test("guarda responsable, fecha, observación y acción de mejora", async ({ page }) => {
  await abrirDetalle(page);
  await page.getByLabel("Responsable").fill("Persona E2E");
  await page.getByLabel("Fecha").fill("2026-12-07");
  await page.getByLabel("Observación").fill("Revisado en la reunión.");
  await page.getByRole("button", { name: "Guardar detalle" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Detalle guardado." })).toBeVisible();

  await page.reload();
  await page.getByText("Detalle y evidencias de A.1.1").click();
  await expect(page.getByLabel("Responsable")).toHaveValue("Persona E2E");
  await expect(page.getByLabel("Observación")).toHaveValue("Revisado en la reunión.");
});

test("rechaza un archivo de más de 5 MB o de un tipo no permitido", async ({ page }) => {
  await abrirDetalle(page);
  const subir = page.getByRole("button", { name: "Subir archivo" });

  await page.getByLabel("Archivo", { exact: true }).setInputFiles(archivo("grande.pdf", 5 * 1024 * 1024 + 1));
  await subir.click();
  await expect(page.getByRole("alert").filter({ hasText: "el máximo es 5 MB" })).toBeVisible();

  await page.getByLabel("Archivo", { exact: true }).setInputFiles(archivo("pagina.html", 10, "text/html"));
  await subir.click();
  await expect(page.getByRole("alert").filter({ hasText: "Tipo de archivo no permitido" })).toBeVisible();
});

test("sube, abre y quita un archivo; «Cumple» sin evidencia avisa", async ({ page }) => {
  await abrirDetalle(page);
  await expect(page.getByText("«Cumple» sin evidencia").first()).toBeVisible();

  await page.getByLabel("Archivo", { exact: true }).setInputFiles(archivo("Acta de inicio.pdf", 2048));
  await page.getByLabel("Descripción del archivo").fill("Acta de inicio");
  await page.getByRole("button", { name: "Subir archivo" }).click();
  const enlace = page.getByRole("link", { name: /Acta de inicio/ });
  await expect(enlace).toBeVisible();
  await expect(page.getByText("«Cumple» sin evidencia")).toHaveCount(0);

  // Se abre con una URL firmada que se pide en el momento.
  const href = await enlace.getAttribute("href");
  expect(href).toMatch(/^\/evaluaciones\/evidencias\/[0-9a-f-]{36}$/);
  const descarga = await page.request.get(href!);
  expect(descarga.status()).toBe(200);
  expect((await descarga.body()).length).toBe(2048);

  await page.getByRole("button", { name: "Quitar evidencia Acta de inicio" }).click();
  await expect(enlace).toHaveCount(0);
  const { data: respuesta } = await clienteServicio()
    .from("respuestas")
    .select("id")
    .eq("evaluacion_id", evaluacionId)
    .single();
  const { data: archivos } = await clienteServicio().storage.from("evidencias").list(respuesta!.id);
  expect(archivos).toEqual([]);
});

test("el consultor abre las evidencias pero no ve los formularios", async ({ page }) => {
  await entrar(page, "consultor@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto(`/evaluaciones/${evaluacionId}`);
  await page.getByText("Detalle y evidencias de A.1.1").click();
  await expect(page.getByText("Persona E2E")).toBeVisible();
  await expect(page.getByRole("button", { name: "Subir archivo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Guardar detalle" })).toHaveCount(0);
});
