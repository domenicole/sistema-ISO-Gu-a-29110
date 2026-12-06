import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

// Ficha de norma (JEA-04, M2 y M3). Necesita Supabase LOCAL: crea una familia de prueba
// con dos normas completas y la borra al terminar. Los textos son ficticios.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
test.skip(!url.startsWith("http://127.0.0.1") || !secreta, "Requiere Supabase local");
// Un solo proceso para este archivo: los datos se crean una vez y se borran al final.
test.describe.configure({ mode: "serial" });

const FAMILIA = "E2E-FICHA";
const norma = (slug: string, tipo: string, orden: number) => ({
  codigo: `E2E ${slug}`,
  slug,
  titulo: `Ficha de prueba ${slug.slice(-1).toUpperCase()}`,
  edicion: "2026",
  tipo,
  proposito: "Propósito de la ficha de prueba.",
  introduccion: "Primer párrafo de la introducción.\n\nSegundo párrafo de la introducción.",
  audiencia: "Equipos de prueba.",
  perfiles: ["Básico", "Intermedio"],
  contenido_principal: ["Primer elemento", "Segundo elemento"],
  normas_vinculadas: ["demo-1", "sin-archivo"],
  fuentes: [{ cita: "Autor, A. (2026). Fuente de prueba.", url: "https://example.com/fuente" }],
  enlace_oficial: "https://example.com/norma",
  tipo_acceso: "pago",
  enlace_verificado_el: "2026-12-06",
  orden,
});

async function limpiar() {
  const cliente = createClient(url, secreta, { auth: { persistSession: false } });
  const { data } = await cliente.from("familias").select("id").eq("codigo", FAMILIA).maybeSingle();
  if (!data) return;
  await cliente.from("normas").delete().eq("familia_id", data.id);
  await cliente.from("familias").delete().eq("id", data.id);
}

test.beforeAll(async () => {
  await limpiar();
  const cliente = createClient(url, secreta, { auth: { persistSession: false } });
  const { data: familia } = await cliente
    .from("familias")
    .insert({ codigo: FAMILIA, nombre: "Familia de prueba E2E", descripcion: "Se borra al terminar." })
    .select("id")
    .single();
  const { data: normas } = await cliente
    .from("normas")
    .insert([
      { ...norma("e2e-ficha-a", "Visión general", 1), familia_id: familia!.id },
      { ...norma("e2e-ficha-b", "Guías", 2), familia_id: familia!.id },
    ])
    .select("id, slug");
  const { data: apartado } = await cliente
    .from("apartados")
    .insert({ norma_id: normas!.find((n) => n.slug === "e2e-ficha-a")!.id, codigo: "X.1", nombre: "Apartado X", proceso: "Proceso X", orden: 1 })
    .select("id")
    .single();
  await cliente.from("items").insert(
    [1, 2, 3, 4, 5].map((n) => ({ apartado_id: apartado!.id, codigo: `X.1.${n}`, enunciado: `Tarea ${n}`, orden: n })),
  );
});

test.afterAll(limpiar);

async function entrar(page: Page, correo: string) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("Local-29110");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/");
}

test("muestra todos los campos de la ficha (M2)", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a");

  await expect(page.getByRole("heading", { level: 1, name: "Ficha de prueba A" })).toBeVisible();
  await expect(page).toHaveTitle("E2E e2e-ficha-a · ISO-Guía 29110");
  const principal = page.getByRole("main");
  await expect(principal.getByText("Edición 2026")).toBeVisible();
  await expect(principal.getByText("Propósito de la ficha de prueba.")).toBeVisible();
  await expect(principal.getByText("Primer párrafo de la introducción.")).toBeVisible();
  await expect(principal.getByText("Segundo párrafo de la introducción.")).toBeVisible();
  await expect(principal.getByText("Equipos de prueba.")).toBeVisible();
  await expect(principal.getByText("Básico, Intermedio")).toBeVisible();
  await expect(principal.getByRole("listitem").filter({ hasText: "Segundo elemento" })).toBeVisible();
  await expect(principal.getByRole("link", { name: "DEMO-1 · Norma de ejemplo" })).toHaveAttribute("href", "/normas/demo-1");
  await expect(principal.getByText("(sin ficha todavía)")).toBeVisible();
  await expect(principal.getByText("Autor, A. (2026). Fuente de prueba.")).toBeVisible();
  await expect(page.getByRole("table", { name: "Apartados de la lista de verificación (5 ítems)" })).toBeVisible();
});

test("el botón de acceso abre el enlace oficial en otra pestaña con su tipo (M3)", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a");

  const acceso = page.getByRole("link", { name: /Descargar o consultar norma/ });
  await expect(acceso).toHaveAttribute("href", "https://example.com/norma");
  await expect(acceso).toHaveAttribute("target", "_blank");
  await expect(acceso).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByText("De pago")).toBeVisible();
  await expect(page.getByText("Enlace verificado el 06 dic 2026")).toBeVisible();
});

test("sin enlace verificado lo indica en lugar del botón", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/demo-1");
  await expect(page.getByText("Por verificar")).toBeVisible();
  await expect(page.getByRole("link", { name: /Descargar o consultar norma/ })).toHaveCount(0);
});

test("«Evaluar» envía la norma a la ruta acordada con SAR-03", async ({ page }) => {
  await entrar(page, "admin@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a");
  const formulario = page.locator("form", { has: page.getByRole("button", { name: "Evaluar" }) });
  await expect(formulario).toHaveAttribute("action", "/evaluaciones/nueva");
  await expect(formulario).toHaveAttribute("method", "post");
  await expect(formulario.locator('input[name="norma"]')).toHaveValue("e2e-ficha-a");
});

test("navega al capítulo siguiente y vuelve al anterior", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a");
  const capitulos = page.getByRole("navigation", { name: "Capítulos" });
  await capitulos.getByRole("link", { name: /Siguiente/ }).click();
  await expect(page).toHaveURL("/normas/e2e-ficha-b");
  await expect(capitulos.getByRole("link", { name: /Siguiente/ })).toHaveCount(0);
  await capitulos.getByRole("link", { name: /Anterior/ }).click();
  await expect(page).toHaveURL("/normas/e2e-ficha-a");
});

test("una norma que no existe muestra «Página no encontrada»", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/no-existe");
  await expect(page.getByRole("heading", { level: 1, name: "Página no encontrada" })).toBeVisible();
});

test("la ficha carga en menos de 2 s (RNF-04)", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a"); // primera visita: calienta el servidor
  const inicio = Date.now();
  await page.goto("/normas/e2e-ficha-a");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(Date.now() - inicio).toBeLessThan(2000);
});

test("la ficha no tiene violaciones de accesibilidad", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await page.goto("/normas/e2e-ficha-a");
  const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(resultado.violations).toEqual([]);
});
