import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { entrar, violaciones } from "./apoyo";

// Mapa de la familia (JEA-05, M1, RF-03). Necesita Supabase LOCAL: crea una familia
// de prueba con tres normas vinculadas y la borra al terminar. Los textos son ficticios.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
test.skip(!url.startsWith("http://127.0.0.1") || !secreta, "Requiere Supabase local");
test.describe.configure({ mode: "serial" });

const FAMILIA = "E2E-MAPA";
const NOMBRE = "Familia de prueba del mapa";
const norma = (slug: string, tipo: string, orden: number, normas_vinculadas: string[]) => ({
  codigo: `E2E ${slug}`,
  slug,
  titulo: `Parte ${slug.slice(-1).toUpperCase()}`,
  edicion: "2026",
  tipo,
  normas_vinculadas,
  orden,
});

function cliente() {
  return createClient(url, secreta, { auth: { persistSession: false } });
}

async function limpiar() {
  const db = cliente();
  const { data } = await db.from("familias").select("id").eq("codigo", FAMILIA).maybeSingle();
  if (!data) return;
  await db.from("normas").delete().eq("familia_id", data.id);
  await db.from("familias").delete().eq("id", data.id);
}

test.beforeAll(async () => {
  await limpiar();
  const db = cliente();
  const { data: familia } = await db
    .from("familias")
    .insert({ codigo: FAMILIA, nombre: NOMBRE, descripcion: "Se borra al terminar." })
    .select("id")
    .single();
  // A y B se declaran mutuamente (una sola línea); C apunta a una norma sin ficha.
  await db
    .from("normas")
    .insert([
      { ...norma("e2e-mapa-a", "Visión general", 1, ["e2e-mapa-b"]), familia_id: familia!.id },
      { ...norma("e2e-mapa-b", "Guías", 2, ["e2e-mapa-a"]), familia_id: familia!.id },
      { ...norma("e2e-mapa-c", "Guías", 3, ["sin-archivo"]), familia_id: familia!.id },
    ]);
});

test.afterAll(limpiar);

async function abrirMapa(page: Page) {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto("/biblioteca/mapa");
  return page.getByRole("region", { name: NOMBRE });
}

test("dibuja los capítulos, las normas y una línea por cada par vinculado", async ({ page }) => {
  const familia = await abrirMapa(page);
  const mapa = familia.getByRole("group", { name: `Mapa de ${FAMILIA}` });

  await expect(mapa.getByRole("group", { name: "Capítulo 1 · Visión general" }).getByRole("link")).toHaveText(
    "E2E e2e-mapa-aParte A",
  );
  await expect(mapa.getByRole("group", { name: "Capítulo 2 · Guías" }).getByRole("link")).toHaveCount(2);
  await expect(mapa.locator("path")).toHaveCount(1);
});

test("cada recuadro se alcanza con el teclado y abre su ficha", async ({ page }) => {
  const familia = await abrirMapa(page);
  await familia.getByRole("link", { name: "Ver el mapa como lista" }).focus();
  await page.keyboard.press("Tab");
  await expect(familia.getByRole("link", { name: "E2E e2e-mapa-a · Parte A" }).first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/normas/e2e-mapa-b");
  await expect(page.getByRole("heading", { level: 1, name: "Parte B" })).toBeVisible();
});

test("la vista en texto lista los mismos vínculos en ambos sentidos", async ({ page }) => {
  const familia = await abrirMapa(page);
  const lista = familia.getByRole("region", { name: "Mapa como lista" });
  const elemento = (parte: string) => lista.getByRole("listitem").filter({ hasText: `Parte ${parte}` });

  await expect(elemento("A")).toContainText("Vinculada con: E2E e2e-mapa-b");
  await expect(elemento("B")).toContainText("Vinculada con: E2E e2e-mapa-a");
  await expect(elemento("C")).toContainText("sin-archivo (sin ficha todavía)");
  await elemento("A").getByRole("link", { name: "E2E e2e-mapa-b" }).click();
  await expect(page).toHaveURL("/normas/e2e-mapa-b");
});

test("se llega desde la biblioteca", async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");
  await page.goto("/biblioteca");
  await page.getByRole("main").getByRole("link", { name: "Ver mapa" }).click();
  await expect(page).toHaveURL("/biblioteca/mapa");
  await expect(page.getByRole("heading", { level: 1, name: "Mapa de la familia" })).toBeVisible();
});

test("el mapa no tiene violaciones de accesibilidad", async ({ page }) => {
  await abrirMapa(page);
  expect(await violaciones(page)).toEqual([]);
});
