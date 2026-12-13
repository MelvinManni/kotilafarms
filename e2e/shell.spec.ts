// The app frame: the grouped rail on desktop; tab bar, Quick actions, More and back links on phones; signing out
import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const RAIL_SECTIONS = ["Today", "Daily log", "Expenses", "Health", "Sales", "Sets", "Feed", "Weights", "Finance", "Reports"];

test("owner gets the grouped side rail on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page);
  const rail = page.getByRole("navigation", { name: "Main" });
  await expect(rail.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
  // On a 1280×800 laptop every section shows without scrolling the rail
  for (const name of RAIL_SECTIONS) await expect(rail.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  await expect(rail.getByRole("group", { name: "Quick access" }).getByRole("link", { name: "Expenses" })).toBeVisible();
  await expect(rail.getByRole("group", { name: "Farm" }).getByRole("link", { name: "Feed" })).toBeVisible();
  await expect(rail.getByRole("group", { name: "Money" }).getByRole("link", { name: "Finance" })).toBeVisible();
  // The rail foot opens the same Quick actions as the phone sheet
  await rail.getByRole("button", { name: "Quick actions" }).click();
  await expect(page.getByRole("menuitem", { name: "New sale" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "New sale" })).toHaveCount(0);
});

test("the rail scrolls to the current page on a short laptop screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signIn(page);
  await page.goto("/reports");
  const rail = page.getByRole("navigation", { name: "Main" });
  const reports = rail.getByRole("link", { name: "Reports" });
  await expect(reports).toHaveAttribute("aria-current", "page");
  await expect(reports).toBeInViewport({ ratio: 1 });
});

test("the name in the rail opens the profile", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: /Your profile: Kosi/ }).click();
  await expect(page.getByRole("heading", { name: "Your profile" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Change password" })).toBeVisible();
});

test("owner on a phone opens Quick actions and starts an expense @phone", async ({ page }) => {
  await signIn(page);
  const button = page.getByRole("button", { name: "Quick actions" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  // The open sheet hides the page behind it from the accessibility tree, so find the button by its label
  await expect(page.locator('button[aria-label="Quick actions"]:visible')).toHaveAttribute("aria-expanded", "true");
  const quick = page.getByRole("dialog", { name: "Quick actions" });
  await expect(quick.getByRole("link", { name: "Log today" })).toBeVisible();
  await expect(quick.getByRole("link", { name: "New sale" })).toBeVisible();
  await quick.getByRole("link", { name: "Add an expense" }).click();
  await expect(page).toHaveURL(/\/expenses\?add=1/);
  await expect(page.getByRole("dialog", { name: /expense/i })).toBeVisible();
});

test("owner on a phone opens More and signs out @phone", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "More" }).click();
  const more = page.getByRole("dialog", { name: "More" });
  // Grouped like the rail, without what the tab bar already has
  await expect(more.getByRole("group", { name: "Quick access" }).getByRole("link", { name: "Expenses" })).toBeVisible();
  await expect(more.getByRole("group", { name: "Money" }).getByRole("link", { name: "Finance" })).toBeVisible();
  await expect(more.getByRole("link", { name: "Sales" })).toHaveCount(0);
  await more.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/settings\/users/);
  await expect(more).toBeHidden();
  // Settings lives in More, so the More tab shows as the current one
  await expect(page.getByRole("button", { name: "More" })).toHaveAttribute("data-current", "");
  await page.getByRole("link", { name: /Your profile: Kosi/ }).click();
  await expect(page).toHaveURL(/\/profile/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/today");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("a nested page names its section and goes back to its parent on a phone @phone", async ({ page }) => {
  await signIn(page);
  await page.goto("/sales/buyers");
  const bar = page.getByRole("banner");
  await expect(bar).toContainText("Sales");
  await bar.getByRole("link", { name: "Back to Sales" }).click();
  await expect(page).toHaveURL(/\/sales$/);
  // A top-level section shows the logo, not a back link
  await expect(bar.getByRole("link", { name: /^Back to/ })).toHaveCount(0);
});

test("a nested page links back to its parent on a laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page);
  await page.goto("/sales/buyers");
  await page.getByRole("main").getByRole("link", { name: "Back to Sales" }).click();
  await expect(page).toHaveURL(/\/sales$/);
});
