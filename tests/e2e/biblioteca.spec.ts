import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { formatearFecha } from "../../src/components/ui/formato";
import type { NormaContenido } from "../../src/domain/contenido";
import { leerContenido } from "../../scripts/contenido";
import { clienteServicio, hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Biblioteca (JEA-03, JEA-08; M1 a M3). Necesita Supabase LOCAL con los datos de desarrollo:
// la «Norma de ejemplo» (demo-1) del seed, con 6 ítems «Ítem de ejemplo N».
test.skip(!hayLocal, "Requiere Supabase local");

/** Texto de la etiqueta de tipo de acceso en la ficha (components/normas/acceso-norma.tsx). */
const TIPO_ACCESO = { gratuito: "Gratuito", pago: "De pago", institucional: "Institucional" } as const;

test.beforeEach(async ({ page }) => {
  await entrar(page, "evaluador@ejemplo.test");
  await expect(page).toHaveURL("/");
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
  // Sin contar resultados: con el contenido real importado coinciden más normas.
  await expect(page.getByRole("status")).toHaveText(/coinciden? con «ITEM de EJEMPLO 4»\.$/);
  await expect(page.getByRole("link", { name: "Norma de ejemplo" })).toBeVisible();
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
    expect(await violaciones(page)).toEqual([]);
  });
}

// Contenido real (JEA-08): carga content/ con el importador de verdad y recorre cada norma
// por la biblioteca, el buscador, el mapa y su ficha. Al terminar borra solo lo que agregó.
test.describe("contenido real de content/", () => {
  test.describe.configure({ mode: "serial" });

  let normas: NormaContenido[] = [];
  const agregadas: { familias: string[]; normas: string[] } = { familias: [], normas: [] };

  test.beforeAll(async () => {
    const { familias, errores } = await leerContenido();
    expect(errores).toEqual([]);
    normas = familias.flatMap((f) => f.normas);

    const cliente = clienteServicio();
    const { data: previas } = await cliente.from("normas").select("slug");
    const { data: familiasPrevias } = await cliente.from("familias").select("codigo");
    const slugsPrevios = new Set(previas?.map((n) => n.slug));
    const codigosPrevios = new Set(familiasPrevias?.map((f) => f.codigo));
    agregadas.normas = normas.map((n) => n.slug).filter((slug) => !slugsPrevios.has(slug));
    agregadas.familias = familias.map((f) => f.familia.codigo).filter((codigo) => !codigosPrevios.has(codigo));

    // El mismo comando que npm run content:import, pero con la base local de la prueba.
    // Node y el CLI de tsx directamente, sin npx: en Windows npx es npx.cmd y no se encuentra.
    execFileSync(process.execPath, [require.resolve("tsx/cli"), "--conditions=react-server", "scripts/importar-contenido.ts"], {
      env: process.env,
      stdio: "pipe",
    });
  });

  test.afterAll(async () => {
    const cliente = clienteServicio();
    if (agregadas.normas.length > 0) await cliente.from("normas").delete().in("slug", agregadas.normas);
    if (agregadas.familias.length > 0) await cliente.from("familias").delete().in("codigo", agregadas.familias);
  });

  test("cada norma aparece en la biblioteca con un enlace a su ficha", async ({ page }) => {
    await page.goto("/biblioteca");
    for (const norma of normas) {
      await expect.soft(page.locator(`main a[href="/normas/${norma.slug}"]`).first(), norma.slug).toBeVisible();
    }
  });

  test("el buscador encuentra cada norma por su código", async ({ page }) => {
    for (const norma of normas) {
      await page.goto(`/biblioteca?q=${encodeURIComponent(norma.codigo)}`);
      await expect.soft(page.getByRole("status"), norma.slug).toHaveText(/coinciden? con/);
      await expect.soft(page.locator(`main a[href="/normas/${norma.slug}"]`).first(), norma.slug).toBeVisible();
    }
  });

  test("el mapa muestra cada norma", async ({ page }) => {
    await page.goto("/biblioteca/mapa");
    const mapa = page.locator("svg");
    for (const norma of normas) {
      await expect.soft(mapa.getByRole("link", { name: `${norma.codigo} · ${norma.titulo}` }), norma.slug).toBeVisible();
    }
  });

  test("cada ficha carga en menos de 2 s con su acceso al documento oficial (M2, M3, RNF-04)", async ({ page }) => {
    test.setTimeout(120_000);
    for (const norma of normas) {
      await page.goto(`/normas/${norma.slug}`); // primera visita: calienta la ruta
      const inicio = Date.now();
      await page.goto(`/normas/${norma.slug}`);
      await expect(page.getByRole("heading", { level: 1, name: norma.titulo })).toBeVisible();
      expect.soft(Date.now() - inicio, `${norma.slug}: tiempo de carga`).toBeLessThan(2000);

      const acceso = page.getByRole("link", { name: /Descargar o consultar norma/ });
      if (norma.enlaceOficial) {
        await expect.soft(acceso, norma.slug).toHaveAttribute("href", norma.enlaceOficial);
        await expect.soft(acceso, norma.slug).toHaveAttribute("target", "_blank");
        if (norma.tipoAcceso) {
          await expect.soft(page.getByText(TIPO_ACCESO[norma.tipoAcceso], { exact: true }), norma.slug).toBeVisible();
        }
        if (norma.enlaceVerificadoEl) {
          await expect.soft(page.getByText(`Enlace verificado el ${formatearFecha(norma.enlaceVerificadoEl)}`), norma.slug).toBeVisible();
        }
      } else {
        await expect.soft(acceso, norma.slug).toHaveCount(0);
        await expect.soft(page.getByText("Por verificar"), norma.slug).toBeVisible();
      }
    }
  });

  test("las fichas reales no tienen violaciones de accesibilidad", async ({ page }) => {
    test.setTimeout(120_000);
    for (const norma of normas) {
      await page.goto(`/normas/${norma.slug}`);
      expect.soft(await violaciones(page), norma.slug).toEqual([]);
    }
  });
});
