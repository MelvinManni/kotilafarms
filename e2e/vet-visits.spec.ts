// Vet visits: an owner records one with a cost from Health, sees it on Expenses, then removes it with a reason
import { expect, test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { dayFromToday, signIn, startSetViaApi } from "./helpers";

test("owner records a vet visit with a cost, sees its expense, then removes it", async ({ page }) => {
  await signIn(page, E2E.owner.email, E2E.owner.password);
  const setId = await startSetViaApi(page, { startDate: dayFromToday(-3) });
  await page.goto(`/sets/${setId}`);
  const setName = (await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0];

  await page.goto("/health?view=vet-visits");
  await page.getByRole("button", { name: "Record a vet visit" }).first().click();
  const sheet = page.getByRole("dialog");
  // Health opens straight on the vet visit form, with no picker and no way back to it
  await expect(sheet.getByRole("heading", { name: "Vet visit", exact: true })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Vet visit", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(sheet.getByRole("button", { name: "Back" })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Save vet visit" }).click();
  await expect(sheet.getByText("Who was the vet?")).toBeVisible();

  await sheet.getByRole("radio", { name: new RegExp(`^${setName}\\b`) }).click();
  await sheet.getByRole("textbox", { name: "Vet's name" }).fill("Dr Okafor");
  // Why they came, what they found and the cost are optional, under More details
  await sheet.getByRole("button", { name: "More details" }).click();
  await sheet.getByRole("textbox", { name: "Why they came" }).fill("Coughing in the front pen");
  await sheet.getByRole("textbox", { name: "Cost" }).fill("15000");
  await sheet.getByRole("button", { name: "Save vet visit" }).click();
  await expect(sheet).toHaveCount(0);

  const visits = page.getByRole("region", { name: "Vet visits", exact: true });
  const row = visits.getByRole("row", { name: /Dr Okafor/ });
  await expect(row).toContainText("₦15,000");
  await expect(row).toContainText(setName);

  // Its cost is a Vet visits expense on the same Set
  await page.goto("/expenses");
  const expense = page.getByRole("row", { name: /Vet visit · Dr Okafor/ });
  await expect(expense).toContainText("Vet visits");
  await expect(expense).toContainText("₦15,000");
  await expect(expense).toContainText(setName);

  // Owners remove a visit with a reason; its expense goes too
  await page.goto("/health?view=vet-visits");
  await visits.getByRole("row", { name: /Dr Okafor/ }).click();
  const detail = page.getByRole("dialog", { name: "Vet visit · Dr Okafor" });
  await detail.getByRole("button", { name: "Remove", exact: true }).click();
  const remove = page.getByRole("dialog", { name: "Remove this vet visit?" });
  await remove.getByRole("textbox", { name: "Why is it being removed?" }).fill("Entered on the wrong day");
  await remove.getByRole("button", { name: "Remove vet visit" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(visits.getByRole("row", { name: /Dr Okafor/ })).toHaveCount(0);

  await page.goto("/expenses");
  // Wait for the list (the Set's day-olds are on it) before checking the visit's expense is gone
  await expect(page.getByRole("row", { name: /day-olds/ }).first()).toBeVisible();
  await expect(page.getByRole("row", { name: /Vet visit · Dr Okafor/ })).toHaveCount(0);
});
