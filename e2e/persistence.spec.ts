import { expect, openSite, test } from "./fixtures";

test("the chosen language survives a reload", async ({ page }) => {
  await openSite(page);
  await page.getByRole("button", { name: "РУС" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page).toHaveTitle("Онлайн-подсчёт очков | Настольные игры");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByText("Итого")).toBeVisible();
});

test("the expansion setup survives a reload", async ({ page }) => {
  await openSite(page);
  await page.getByRole("button", { name: "Everdell", exact: true }).click();
  await page.getByRole("button", { name: "Pearlbrook" }).click();

  await page.reload();
  await page.getByRole("button", { name: "Everdell", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pearlbrook" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".sheet-row-expansion").first()).toBeVisible();
});
