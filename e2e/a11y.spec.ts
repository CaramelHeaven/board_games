import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, openSite, test } from "./fixtures";

async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  // Report the rule and the offending markup, not the whole axe payload.
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}

for (const locale of ["en", "ru", "zh"]) {
  test.describe(`accessibility (${locale})`, () => {
    test("the page with a sheet open", async ({ page }) => {
      await openSite(page, locale);
      await page.locator(".sheet-row").first().waitFor();
      expect(await violations(page)).toEqual([]);
    });

    test("a sheet with an expansion switched on", async ({ page }) => {
      await openSite(page, locale);
      await page.locator(".game-card").nth(6).click(); // Wingspan
      await page.locator(".expansion-chip").first().click();
      await page.locator(".sheet-row-expansion").first().waitFor();
      expect(await violations(page)).toEqual([]);
    });

    test("an open rules dialog", async ({ page }) => {
      await openSite(page, locale);
      await page.locator("button.token").first().click();
      await page.getByRole("dialog").waitFor();
      expect(await violations(page)).toEqual([]);
    });
  });
}
