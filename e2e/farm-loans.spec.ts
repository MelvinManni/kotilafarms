// Farm loans: an owner records a bank loan with its monthly repayment, records and removes a payment; managers can't open it
import { expect, test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { signIn } from "./helpers";

test("owner records a farm loan and a repayment", async ({ page }) => {
  await signIn(page, E2E.owner.email, E2E.owner.password);
  await page.goto("/finance");
  await page.getByRole("tab", { name: "Farm loans" }).click();
  await expect(page).toHaveURL(/\/finance\/loans$/);
  await expect(page.getByText("No farm loans yet.")).toBeVisible();

  await page.getByRole("button", { name: "Record a loan" }).click();
  let sheet = page.getByRole("dialog");
  await sheet.getByRole("textbox", { name: "Lender" }).fill("LAPO Bank");
  await sheet.getByRole("textbox", { name: "Amount borrowed" }).fill("1000000");
  await sheet.getByRole("textbox", { name: "Interest a year" }).fill("24");
  await sheet.getByRole("textbox", { name: "Number of repayments" }).fill("12");
  await sheet.getByRole("button", { name: "Use ₦94,560" }).click();
  await expect(sheet.getByRole("textbox", { name: "Each repayment" })).toHaveValue("94,560");
  await expect(sheet).toContainText("₦134,720");
  await page.screenshot({ path: "test-results/farm-loan-sheet.png", fullPage: true });
  await sheet.getByRole("button", { name: "Save loan" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("row", { name: /^LAPO Bank/ })).toContainText("₦94,560 a month for 12 months");
  await expect(page.getByRole("row", { name: /^LAPO Bank/ })).toContainText("On track");
  await page.screenshot({ path: "test-results/farm-loans.png", fullPage: true });

  await page.getByRole("row", { name: /^LAPO Bank/ }).click();
  await expect(page).toHaveURL(/\/finance\/loans\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Loan from LAPO Bank" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Repayment schedule" }).getByRole("listitem")).toHaveCount(12);

  await page.getByRole("button", { name: "Record a payment" }).first().click();
  sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("textbox", { name: "Amount paid" })).toHaveValue("94,560");
  await sheet.getByRole("button", { name: "Save payment" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Repayment schedule" }).getByRole("listitem").first()).toContainText("Paid");
  await expect(page.getByRole("list", { name: "Payments made" })).toContainText("₦94,560");
  await page.screenshot({ path: "test-results/farm-loan.png", fullPage: true });

  await page.getByRole("button", { name: /^Remove the ₦94,560 payment/ }).click();
  sheet = page.getByRole("dialog");
  await sheet.getByRole("textbox", { name: "Why is it being removed?" }).fill("Entered on the wrong loan");
  await sheet.getByRole("button", { name: "Remove payment" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText("No payments yet.")).toBeVisible();
});

test("managers can't open farm loans", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  await page.goto("/finance");
  await expect(page.getByRole("tab", { name: "Farm loans" })).toHaveCount(0);
  await page.goto("/finance/loans");
  await expect(page).not.toHaveURL(/\/finance\/loans/);
});
