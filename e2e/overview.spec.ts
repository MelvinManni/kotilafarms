// Reports Overview: Sets at a glance and the charts for a farm with a running Set, the empty farm, and recorders kept out
import { expect, test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { dayFromToday, signIn, startSetViaApi } from "./helpers";

test("owner sees the farm at a glance with deaths by week", async ({ page }) => {
  await signIn(page, E2E.owner.email, E2E.owner.password);
  const setId = await startSetViaApi(page, { intake: 180 });
  const logged = await page.request.post(`/api/sets/${setId}/logs`, { data: { clientId: crypto.randomUUID(), date: dayFromToday(0), deaths: 2 } });
  expect(logged.ok()).toBe(true);
  const { number } = (await (await page.request.get(`/api/sets/${setId}`)).json()) as { number: number };
  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "Reports", level: 1 })).toBeVisible();
  const table = page.getByRole("table", { name: "Sets at a glance" });
  await expect(table).toBeVisible();
  // 180 day-olds, 2 died
  await expect(table.getByRole("row", { name: new RegExp(`\\bSet ${number}\\b`) })).toContainText("178");
  await expect(page.getByRole("img", { name: "Deaths by week", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Money in and out by month", exact: true })).toBeVisible();
});

test("a bar's tooltip stays inside the chart on a phone-width screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signIn(page, E2E.owner.email, E2E.owner.password);
  await page.goto("/reports");
  await expect(page.getByRole("img", { name: "Money in and out by month", exact: true })).toBeVisible();
  const bars = page.getByRole("img", { name: /^Money (in|out), / });
  const tip = page.locator("div[aria-hidden='true'].pointer-events-none");
  for (let i = 0; i < (await bars.count()); i++) {
    await bars.nth(i).hover();
    await expect(tip).toBeVisible();
    // The tooltip's parent is the chart box
    const inside = await tip.evaluate((el) => {
      const t = el.getBoundingClientRect();
      const box = el.parentElement!.getBoundingClientRect();
      return t.left >= box.left - 0.5 && t.right <= box.right + 0.5;
    });
    expect(inside, `tooltip of bar ${i + 1}`).toBe(true);
  }
});

test.describe("an empty farm", () => {
  // Requests must reach page.route, not the service worker
  test.use({ serviceWorkers: "block" });

  test("invites starting a Set when there are none", async ({ page }) => {
    await signIn(page, E2E.owner.email, E2E.owner.password);
    // Other specs have already started Sets in this database, so the API answers as a blank farm would
    await page.route("**/api/reports/overview", (route) =>
      route.fulfill({ json: { summary: "No Sets yet. Start one to see the farm here.", sets: [], deathsByWeek: [], moneyByMonth: [], growth: null, feedPrice: null } }),
    );
    await page.goto("/reports");
    await expect(page.getByRole("heading", { name: "No Sets yet" })).toBeVisible();
    await expect(page.getByText("Start a Set and its deaths, money and growth show here.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start a new Set" })).toBeVisible();
    await expect(page.getByRole("table", { name: "Sets at a glance" })).toHaveCount(0);
  });
});

test("recorders can't open Reports", async ({ page }) => {
  await signIn(page, E2E.recorder.email, E2E.recorder.password);
  await page.goto("/reports");
  await expect(page).toHaveURL(/\/today$/);
});
