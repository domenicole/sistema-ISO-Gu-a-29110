import { expect, test } from "@playwright/test";
import { violaciones } from "./apoyo";

// No necesita base de datos: sin cookies de sesión no se consulta a Supabase.
test.describe("Humo: acceso", () => {
  test("sin sesión, la raíz lleva a iniciar sesión", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/login");
    await expect(
      page.getByRole("heading", { level: 1, name: "ISO-Guía 29110" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();
  });

  for (const esquema of ["light", "dark"] as const) {
    test(`la pantalla de acceso no tiene violaciones de accesibilidad en modo ${esquema} (RNF-07)`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: esquema });
      await page.goto("/login");
      expect(await violaciones(page)).toEqual([]);
    });
  }
});
