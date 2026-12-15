import { cell, expect, openSite, test, totals } from "./fixtures";

test("sums a two-player Great Western Trail game and names the leader", async ({
  page,
}) => {
  await openSite(page);

  await cell(page, "Dollars remaining", 1).fill("23"); // 4
  await cell(page, "VP from building tiles", 1).fill("18");
  await cell(page, "Disc cleared from player board", 1).check(); // 3
  await cell(page, "VP from cattle cards", 2).fill("30");
  await cell(page, "Workers on spaces 5 and 6", 2).fill("1"); // 4

  await expect(totals(page).nth(0)).toHaveText("25");
  await expect(totals(page).nth(1)).toHaveText("34");
  await expect(page.getByRole("status")).toHaveText("Leader: player 2");
});

test("cleans typed input as you go", async ({ page }) => {
  await openSite(page);
  const input = cell(page, "VP from hazard tiles", 1);

  await input.pressSequentially("-4x2");
  await expect(input).toHaveValue("-42");
  await expect(totals(page).nth(0)).toHaveText("-42");
});

test("calls a tie", async ({ page }) => {
  await openSite(page);
  await cell(page, "VP from cities with discs", 1).fill("9");
  await cell(page, "VP from cities with discs", 2).fill("9");
  await expect(page.getByRole("status")).toHaveText("Tie: players 1, 2");
});

test("Wingspan with Oceania scores nectar against the table", async ({
  page,
}) => {
  await openSite(page);
  await page.getByRole("button", { name: "Wingspan", exact: true }).click();
  await page.getByRole("button", { name: "Oceania" }).click();

  await cell(page, "Nectar in the forest", 1).fill("3");
  await cell(page, "Nectar in the forest", 2).fill("3");
  await cell(page, "Nectar in the forest", 3).fill("1");

  // tied for the most: (5 + 2) / 2 = 3 each; third place scores nothing
  await expect(totals(page).nth(0)).toHaveText("3");
  await expect(totals(page).nth(1)).toHaveText("3");
  await expect(totals(page).nth(2)).toHaveText("0");
});

test("a sheet survives a detour to another game", async ({ page }) => {
  await openSite(page);
  await cell(page, "VP from cattle cards", 3).fill("17");
  await page.getByRole("button", { name: "Orléans" }).click();
  await page
    .getByRole("button", { name: "Great Western Trail", exact: true })
    .click();
  await expect(cell(page, "VP from cattle cards", 3)).toHaveValue("17");
});
