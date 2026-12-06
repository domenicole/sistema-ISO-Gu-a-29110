// Pasos comunes de las pruebas de navegador.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CLAVE } from "../integration/apoyo";

/** Violaciones de accesibilidad WCAG 2 A y AA de la página actual (RNF-07). */
export async function violaciones(page: Page) {
  const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return resultado.violations;
}

/** Llena el formulario de acceso y lo envía. No espera el resultado. */
export async function entrar(page: Page, correo: string, clave = CLAVE) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}
