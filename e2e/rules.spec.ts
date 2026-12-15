import { expect, openSite, test } from "./fixtures";

test("a token opens the rules with their artwork and Escape closes them", async ({
  page,
}) => {
  await openSite(page);
  await page
    .getByRole("button", { name: "Rules: VP from cattle cards" })
    .click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("VP from cattle cards");

  const art = dialog.locator(".rule-dialog-art");
  expect(await art.count()).toBeGreaterThan(0);
  for (const image of await art.all()) {
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("the close button and the backdrop both close the dialog", async ({
  page,
}) => {
  await openSite(page);
  const token = page.getByRole("button", { name: "Rules: Dollars remaining" });
  const dialog = page.getByRole("dialog");

  await token.click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();

  await token.click();
  await expect(dialog).toBeVisible();
  // the top-left corner of the viewport is backdrop, never dialog content
  await page.mouse.click(2, 2);
  await expect(dialog).toBeHidden();
});
