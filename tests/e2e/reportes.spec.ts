import { expect, test } from "@playwright/test";
import { hayLocal } from "../integration/apoyo";
import { entrar } from "./apoyo";
import { borrarDatosTablero, crearDatosTablero, type DatosTablero } from "./datos-tablero";

// Descarga de reportes (DAN-07: M6, RF-13). Solo contra Supabase local.
test.skip(!hayLocal, "Requiere Supabase local");

const NOMBRE = `Organización E2E reportes ${Date.now()}`;
let datos: DatosTablero;

test.beforeAll(async () => {
  datos = await crearDatosTablero(NOMBRE);
});
test.afterAll(async () => {
  await borrarDatosTablero(NOMBRE);
});

test("sin sesión, los reportes llevan a iniciar sesión", async ({ request }) => {
  for (const formato of ["pdf", "xlsx"]) {
    const respuesta = await request.get(`/reportes/${datos.actualId}/${formato}`, { maxRedirects: 0 });
    expect(respuesta.status(), formato).toBeGreaterThanOrEqual(300);
    expect(respuesta.status(), formato).toBeLessThan(400);
    expect(respuesta.headers().location, formato).toContain("/login");
  }
});

test.describe("con sesión de consultor", () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page, "consultor@ejemplo.test");
    await expect(page).toHaveURL("/");
  });

  test("descarga el PDF desde el tablero", async ({ page }) => {
    await page.goto(`/tablero/${datos.organizacionId}`);
    const descarga = page.waitForEvent("download");
    await page.getByRole("link", { name: "Descargar el reporte PDF de DEMO-1" }).click();
    const archivo = await descarga;
    expect(archivo.suggestedFilename()).toMatch(/^reporte-demo-1-\d{4}-\d{2}-\d{2}\.pdf$/);

    const respuesta = await page.request.get(`/reportes/${datos.actualId}/pdf`);
    expect(respuesta.headers()["content-type"]).toBe("application/pdf");
    expect((await respuesta.body()).subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });

  test("descarga la hoja de cálculo", async ({ page }) => {
    const respuesta = await page.request.get(`/reportes/${datos.actualId}/xlsx`);
    expect(respuesta.ok()).toBe(true);
    expect(respuesta.headers()["content-type"]).toContain("spreadsheetml");
    expect(respuesta.headers()["content-disposition"]).toMatch(/filename="reporte-demo-1-.*\.xlsx"/);
    expect((await respuesta.body()).subarray(0, 2).toString("latin1")).toBe("PK");
  });

  test("una evaluación cerrada también tiene reporte, y una que no existe responde 404", async ({ page }) => {
    expect((await page.request.get(`/reportes/${datos.anteriorId}/pdf`)).ok()).toBe(true);
    const inexistente = await page.request.get("/reportes/00000000-0000-4000-a000-00000000dead/xlsx");
    expect(inexistente.status()).toBe(404);
  });
});
