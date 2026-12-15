import { test as base, expect, type Page } from "@playwright/test";

/*
 * Every test fails on a console error or an uncaught exception, so a broken
 * hydration or a 404 on an asset cannot slip through a test that happens to
 * look elsewhere.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(message.text());
        }
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Fresh visit with a fixed language, independent of the machine's locale. */
export async function openSite(page: Page, locale = "en") {
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("e2e-seeded")) {
      localStorage.setItem("board-games:locale", value);
      sessionStorage.setItem("e2e-seeded", "1");
    }
  }, locale);
  await page.goto("./");
}

export function cell(page: Page, label: string, player: number) {
  return page.getByLabel(`${label}, player ${String(player)}`, { exact: true });
}

export function totals(page: Page) {
  return page.locator(".sheet-total");
}
