import { expect, test } from "@playwright/test";
import { hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";
import { borrarDatosTablero, crearDatosTablero, type DatosTablero } from "./datos-tablero";

// Tablero de estado con datos conocidos (DAN-07: M5, RF-09 a RF-12, RF-14). Los valores
// esperados están calculados a mano en datos-tablero.ts. Solo contra Supabase local.
test.skip(!hayLocal, "Requiere Supabase local");

const NOMBRE = `Organización E2E tablero ${Date.now()}`;
let datos: DatosTablero;

test.beforeAll(async () => {
  datos = await crearDatosTablero(NOMBRE);
});
test.afterAll(async () => {
  await borrarDatosTablero(NOMBRE);
});

test.beforeEach(async ({ page }) => {
  // El consultor solo consulta: el tablero es para todos los roles.
  await entrar(page, "consultor@ejemplo.test");
  await expect(page).toHaveURL("/");
});

test("la portada muestra el cumplimiento global de la organización y lleva a su detalle", async ({ page }) => {
  await page.goto("/tablero");
  const fila = page.getByRole("row", { name: new RegExp(NOMBRE) });
  await expect(fila).toContainText("1 de");
  await expect(fila).toContainText("70 %");
  await expect(fila).toContainText("En progreso");

  await fila.getByRole("link", { name: NOMBRE }).click();
  await expect(page).toHaveURL(`/tablero/${datos.organizacionId}`);
  await expect(page.getByRole("heading", { level: 1, name: NOMBRE })).toBeVisible();
});

test("indicadores, estado por norma y avance por proceso coinciden con el cálculo a mano", async ({ page }) => {
  await page.goto(`/tablero/${datos.organizacionId}`);

  await expect(page.getByText("Cumplimiento global")).toBeVisible();
  const norma = page.getByRole("table", { name: "Estado por norma" }).getByRole("row", { name: /DEMO-1/ });
  await expect(norma).toContainText("70 %");
  await expect(norma).toContainText("En progreso");

  const procesos = page.getByRole("table", { name: /DEMO-1 · Norma de ejemplo$/ });
  await expect(procesos.getByRole("row", { name: /Gestión de ejemplo/ })).toContainText("100 %");
  await expect(procesos.getByRole("row", { name: /Gestión de ejemplo/ })).toContainText("Conforme");
  await expect(procesos.getByRole("row", { name: /Implementación de ejemplo/ })).toContainText("25 %");
  await expect(procesos.getByRole("row", { name: /Implementación de ejemplo/ })).toContainText("En inicio");
});

test("una norma sin evaluación aparece como «No iniciado»", async ({ page }) => {
  await page.goto(`/tablero/${datos.organizacionId}`);
  const filas = page
    .getByRole("table", { name: "Estado por norma" })
    .getByRole("row")
    .filter({ hasText: "Sin evaluar" });
  // Basta con que haya otras normas registradas (contenido importado o de otras pruebas).
  if ((await filas.count()) > 0) await expect(filas.first()).toContainText("No iniciado");
});

test("las brechas se filtran y señalan las que no tienen acción de mejora (RF-12)", async ({ page }) => {
  await page.goto(`/tablero/${datos.organizacionId}`);
  const brechas = page.locator("#brechas");
  await expect(brechas).toContainText("2 brechas en total; 1 sin acción de mejora");
  await expect(brechas.getByRole("row", { name: /A\.2\.1/ })).toContainText("Revisar la construcción");
  await expect(brechas.getByRole("row", { name: /A\.2\.3/ })).toContainText("Sin acción de mejora");

  await brechas.getByLabel("Solo sin acción de mejora").check();
  await brechas.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/sinAccion=1/);
  await expect(page.getByRole("table", { name: "Brechas pendientes: 1 de 2" })).toBeVisible();
  await expect(page.locator("#brechas").getByRole("row", { name: /A\.2\.1/ })).toHaveCount(0);
});

test("la evolución compara las dos evaluaciones: 50 % → 70 % (+20 pp) (RF-14)", async ({ page }) => {
  await page.goto(`/tablero/${datos.organizacionId}`);
  const evolucion = page.getByRole("table", { name: /DEMO-1 · Norma de ejemplo: 2 evaluaciones/ });
  await expect(evolucion.getByRole("row", { name: /n\.º 1/ })).toContainText("Primera evaluación");
  await expect(evolucion.getByRole("row", { name: /n\.º 1/ })).toContainText("50 %");
  await expect(evolucion.getByRole("row", { name: /n\.º 2/ })).toContainText("+20 pp");
});

test("una organización que no existe muestra «Página no encontrada»", async ({ page }) => {
  await page.goto("/tablero/00000000-0000-4000-a000-00000000dead");
  await expect(page.getByRole("heading", { level: 1, name: "Página no encontrada" })).toBeVisible();
});

test("el tablero carga en menos de 2 s y no tiene violaciones de accesibilidad (RNF-04, RNF-07)", async ({ page }) => {
  // Primera visita para compilar la ruta en desarrollo; se mide la segunda.
  await page.goto(`/tablero/${datos.organizacionId}`);
  const inicio = Date.now();
  await page.goto(`/tablero/${datos.organizacionId}`);
  await expect(page.getByRole("heading", { level: 1, name: NOMBRE })).toBeVisible();
  expect(Date.now() - inicio).toBeLessThan(2000);

  for (const esquema of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: esquema });
    for (const ruta of ["/tablero", `/tablero/${datos.organizacionId}`]) {
      await page.goto(ruta);
      expect(await violaciones(page), `${ruta} en modo ${esquema}`).toEqual([]);
    }
  }
});
