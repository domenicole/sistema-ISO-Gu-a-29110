import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Humo: página de inicio", () => {
  test("muestra el nombre del sistema", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "ISO-Guía 29110" }),
    ).toBeVisible();
  });

  test("no tiene violaciones de accesibilidad (RNF-07)", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
