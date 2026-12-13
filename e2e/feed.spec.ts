// Feed: a manager adds a feed in Settings, records a purchase from the Feed page, and sees stock, price and the run-out warning; the rail button's picker records one too
import { expect, test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { dayFromToday, signIn, startSetViaApi } from "./helpers";

test("manager adds a feed, buys it, and is warned before it runs out", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  const setId = await startSetViaApi(page, { startDate: dayFromToday(-5) });
  await page.goto(`/sets/${setId}`);
  const setName = (await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0];

  await page.goto("/settings/feed");
  await page.getByRole("button", { name: "Add a feed" }).click();
  const add = page.getByRole("dialog");
  await add.getByRole("button", { name: "Grower", exact: true }).click();
  await add.getByRole("textbox", { name: "Brand" }).fill("Breedwell");
  await add.getByRole("button", { name: "Add feed" }).click();
  await expect(page.getByRole("row", { name: /Grower · Breedwell/ })).toBeVisible();

  await page.goto("/feed");
  await expect(page.getByText("No feed bought yet")).toBeVisible();
  await page.getByRole("button", { name: "Record a feed purchase" }).first().click();
  const sheet = page.getByRole("dialog");
  // The Feed page opens Add an expense straight on the feed form, with no picker to go back to
  await expect(sheet.getByRole("heading", { name: "Feed purchase", exact: true })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Feed bags", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(sheet.getByRole("button", { name: "Back" })).toHaveCount(0);
  await sheet.getByRole("combobox", { name: "Feed" }).click();
  await page.getByRole("option", { name: "Grower · Breedwell" }).click();
  await sheet.getByRole("textbox", { name: "Bags" }).fill("4");
  await sheet.getByRole("textbox", { name: "Total cost" }).fill("99200");
  await expect(sheet.getByRole("textbox", { name: "Price per bag" })).toHaveValue("24,800");
  await sheet.getByRole("button", { name: "Save purchase" }).click();
  await expect(sheet.getByText("Choose a Set or farm overhead before saving.")).toBeVisible();
  // Supplier and transport are optional, under More details
  await sheet.getByRole("button", { name: "More details" }).click();
  await sheet.getByRole("textbox", { name: "Supplier" }).fill("Breedwell depot");
  await sheet.getByRole("textbox", { name: "Transport (separate line)" }).fill("3000");
  await sheet.getByRole("radio", { name: new RegExp(`^${setName}\\b`) }).click();
  await sheet.getByRole("button", { name: "Save purchase" }).click();
  await expect(sheet).toHaveCount(0);

  await expect(page.getByRole("region", { name: "Grower · Breedwell", exact: true })).toContainText("4 bags");
  // Every buy is on the Purchases view
  await page.getByRole("tab", { name: /^Purchases/ }).click();
  await expect(page).toHaveURL(/\/feed\?view=purchases/);
  await expect(page.getByRole("row", { name: /Grower · Breedwell/ })).toContainText("₦99,200");

  // A new feed can be added from the purchase itself, and is picked straight away
  await page.getByRole("button", { name: "Record a feed purchase" }).first().click();
  const again = page.getByRole("dialog");
  await again.getByRole("combobox", { name: "Feed" }).fill("Topfeed");
  await page.getByRole("button", { name: 'Add "Topfeed" as a feed' }).click();
  const addFeed = page.getByRole("dialog", { name: "Add a feed" });
  await expect(addFeed.getByRole("textbox", { name: "Brand" })).toHaveValue("Topfeed");
  await addFeed.getByRole("button", { name: "Finisher", exact: true }).click();
  await addFeed.getByRole("button", { name: "Add feed" }).click();
  await expect(addFeed).toHaveCount(0);
  await expect(again.getByRole("combobox", { name: "Feed" })).toHaveValue("Finisher · Topfeed");
  await again.getByRole("button", { name: "Change Finisher · Topfeed" }).click();
  const change = page.getByRole("dialog", { name: "Change feed" });
  await change.getByRole("button", { name: "Delete feed" }).click();
  await change.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(change).toHaveCount(0);
  await expect(again.getByRole("combobox", { name: "Feed" })).toHaveValue("");
  await again.getByRole("button", { name: "Close" }).click();
  await expect(again).toHaveCount(0);

  // Two days of 1 bag each: 2 bags left, about 2 days
  const feedTypeId = ((await (await page.request.get("/api/feed/types")).json()) as { id: string; brand: string }[]).find((t) => t.brand === "Breedwell")!.id;
  for (const n of [1, 0]) {
    const res = await page.request.post(`/api/sets/${setId}/logs`, { data: { clientId: crypto.randomUUID(), date: dayFromToday(-n), deaths: 0, feedTypeId, feedQty: 1, feedUnit: "bags" } });
    expect(res.ok()).toBe(true);
  }
  await page.reload();
  await expect(page.getByText("Grower runs out in about 2 days")).toBeVisible();
  await page.goto("/today");
  // Today shows the first few tasks; open the rest when there are many
  await expect(page.getByRole("heading", { name: "Needs doing today" })).toBeVisible();
  const showAll = page.getByRole("button", { name: /^Show all/ });
  if (await showAll.isVisible()) await showAll.click();
  await expect(page.getByRole("link", { name: /Grower runs out in about 2 days/ })).toBeVisible();
});

// Runs after the test above, which needs a Feed page with nothing bought yet
test("the rail button opens the picker, and Feed records a purchase on a laptop", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  const setId = await startSetViaApi(page, { startDate: dayFromToday(-2) });
  await page.goto(`/sets/${setId}`);
  const setName = (await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0];
  const feed = await page.request.post("/api/feed/types", { data: { kind: "starter", brand: "Railfeed", kgPerBag: 25 } });
  expect(feed.ok()).toBe(true);

  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Quick actions" }).click();
  await page.getByRole("menuitem", { name: "Add an expense" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "Add an expense", exact: true })).toBeVisible();
  // Back returns to the three picks
  await sheet.getByRole("radio", { name: /^Health/ }).click();
  await expect(sheet.getByRole("heading", { name: "Medicine or vaccine", exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "Back" }).click();
  await expect(sheet.getByRole("heading", { name: "Add an expense", exact: true })).toBeVisible();
  await sheet.getByRole("radio", { name: /^Feed/ }).click();
  await expect(sheet.getByRole("heading", { name: "Feed purchase", exact: true })).toBeVisible();

  await sheet.getByRole("combobox", { name: "Feed" }).click();
  await page.getByRole("option", { name: "Starter · Railfeed" }).click();
  await sheet.getByRole("textbox", { name: "Bags" }).fill("2");
  await sheet.getByRole("textbox", { name: "Price per bag" }).fill("21000");
  await expect(sheet.getByRole("textbox", { name: "Total cost" })).toHaveValue("42,000");
  await sheet.getByRole("radio", { name: new RegExp(`^${setName}\\b`) }).click();
  await sheet.getByRole("button", { name: "Save purchase" }).click();
  await expect(sheet).toHaveCount(0);

  // The purchase is a Feed expense on the Set
  await expect(page).toHaveURL(/\/expenses$/);
  const row = page.getByRole("row", { name: /2 bags starter · railfeed/ });
  await expect(row).toContainText("₦42,000");
  await expect(row).toContainText(setName);
});
