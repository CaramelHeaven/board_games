import { cell, expect, openSite, test } from "./fixtures";

const GAME_COUNT = 14;

test("the prerendered page already carries the catalogue without JS", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("./");

  await expect(page.locator(".game-card")).toHaveCount(GAME_COUNT);
  await expect(page.locator(".sheet-row").first()).toBeVisible();
  await expect(page).toHaveTitle("Online score calculator | Board games");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /winner of popular board games/,
  );
  await context.close();
});

test("loads, hydrates and accepts input", async ({ page }) => {
  await openSite(page);
  await expect(page.locator(".game-card")).toHaveCount(GAME_COUNT);
  await cell(page, "VP from cattle cards", 1).fill("12");
  await expect(page.locator(".sheet-total").first()).toHaveText("12");
});

test("every game opens its own sheet", async ({ page }) => {
  await openSite(page);
  const cards = page.locator(".game-card");

  for (let index = 0; index < GAME_COUNT; index += 1) {
    const card = cards.nth(index);
    const name = await card.getAttribute("aria-label");
    await card.click();

    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(name!);
    expect(await page.locator(".sheet-row").count()).toBeGreaterThan(0);
  }
});

test("every cover image actually loads", async ({ page }) => {
  await openSite(page);
  const images = page.locator(".game-card-image");
  await expect(images).toHaveCount(GAME_COUNT);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
});
