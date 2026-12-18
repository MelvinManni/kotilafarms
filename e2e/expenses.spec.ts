// Add an expense: Others needs a Set or overhead and never lists Feed or Health costs; two Sets can share one bill; a Set filter carries into the form; unsent entries of every kind show; the + tab opens the Feed / Health / Others picker on a phone
import { expect, test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { signIn, startSetViaApi } from "./helpers";

// Feed, medicine and vet costs are recorded under Feed and Health, never on the Others form
const SECTIONED = ["Feed", "Medicine and vaccines", "Vet visits"];

test("manager must choose a Set or overhead, then the expense counts", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  const setId = await startSetViaApi(page, { intake: 100, dayOldUnitCost: 1000 });
  await page.goto(`/sets/${setId}`);
  const setName = (await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0];

  await page.goto("/expenses");
  await page.getByRole("button", { name: "Add expense" }).first().click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "Add an expense", exact: true })).toBeVisible();
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await expect(sheet.getByRole("heading", { name: "Other expense", exact: true })).toBeVisible();
  await sheet.getByRole("textbox", { name: "Amount" }).fill("18500");
  await sheet.getByRole("combobox", { name: "Category" }).click();
  await expect(page.getByRole("option", { name: "Litter", exact: true })).toBeVisible();
  for (const name of SECTIONED) await expect(page.getByRole("option", { name, exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "Litter", exact: true }).click();
  await sheet.getByRole("textbox", { name: "What for" }).fill("12 bags of sawdust");
  await sheet.getByRole("button", { name: "Save expense" }).click();
  await expect(sheet.getByText("Choose a Set or farm overhead before saving.")).toBeVisible();

  await sheet.getByRole("checkbox", { name: new RegExp(`^${setName}`) }).click();
  await sheet.getByRole("button", { name: "Save expense" }).click();
  await expect(sheet).toHaveCount(0);
  const row = page.getByRole("row", { name: /12 bags of sawdust/ });
  await expect(row).toContainText("₦18,500");
  await expect(row).toContainText(setName);

  await page.goto(`/sets/${setId}`);
  await expect(page.getByText("₦118,500").first()).toBeVisible();
});

test("one bill shared by two Sets is split evenly between them", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  const first = await startSetViaApi(page, { intake: 100, dayOldUnitCost: 1000 });
  const second = await startSetViaApi(page, { intake: 100, dayOldUnitCost: 1000 });
  const names: string[] = [];
  for (const id of [first, second]) {
    await page.goto(`/sets/${id}`);
    names.push((await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0]);
  }

  await page.goto("/expenses");
  await page.getByRole("button", { name: "Add expense" }).first().click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await sheet.getByRole("textbox", { name: "Amount" }).fill("30001");
  await sheet.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Misc", exact: true }).click();
  await sheet.getByRole("textbox", { name: "What for" }).fill("Diesel shared by two pens");
  await sheet.getByRole("checkbox", { name: new RegExp(`^${names[0]}`) }).click();
  await sheet.getByRole("checkbox", { name: new RegExp(`^${names[1]}`) }).click();
  // The lower-numbered Set carries the odd naira
  await expect(sheet.getByText(`Shared evenly: ${names[0]} ₦15,001 · ${names[1]} ₦15,000`)).toBeVisible();
  await sheet.getByRole("button", { name: "Save expense" }).click();
  await expect(sheet).toHaveCount(0);
  const rows = page.getByRole("row", { name: /Diesel shared by two pens/ });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("₦30,001 in all");

  await page.goto(`/sets/${first}`);
  await expect(page.getByText("₦115,001").first()).toBeVisible();
});

test("adding from a Set starts the form on it, and closing keeps the page on that Set", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  const setId = await startSetViaApi(page, { intake: 100, dayOldUnitCost: 1000 });
  await page.goto(`/sets/${setId}`);
  const setName = (await page.getByRole("heading", { level: 1 }).textContent())!.match(/Set \d+/)![0];

  await page.getByRole("link", { name: "Add expense" }).click();
  await expect(page).toHaveURL(new RegExp(`/expenses\\?add=1&set=${setId}$`));
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await expect(sheet.getByRole("checkbox", { name: new RegExp(`^${setName}`) })).toHaveAttribute("aria-checked", "true");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toHaveCount(0);
  // Closing drops ?add= but keeps the Set filter
  await expect(page).toHaveURL(new RegExp(`/expenses\\?set=${setId}$`));

  // The page's own button starts on the filtered Set too
  await page.getByRole("button", { name: "Add expense" }).first().click();
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await expect(sheet.getByRole("checkbox", { name: new RegExp(`^${setName}`) })).toHaveAttribute("aria-checked", "true");
});

test("entries waiting on this phone show on Expenses, Health ones too", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  // The farm records never answer, so what is saved stays on the phone
  await page.route("**/api/sync", (route) => route.abort("connectionreset"));
  await page.goto("/expenses");
  const sheet = page.getByRole("dialog");

  await page.getByRole("button", { name: "Add expense" }).first().click();
  await sheet.getByRole("radio", { name: /^Health/ }).click();
  await sheet.getByRole("button", { name: "Vet visit", exact: true }).click();
  await sheet.getByRole("radio", { name: /Farm overhead/ }).click();
  await sheet.getByRole("textbox", { name: "Vet's name" }).fill("Dr Okafor");
  await sheet.getByRole("button", { name: "Save vet visit" }).click();
  await sheet.getByRole("button", { name: "Close", exact: true }).last().click();
  await expect(sheet).toHaveCount(0);

  await page.getByRole("button", { name: "Add expense" }).first().click();
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await sheet.getByRole("textbox", { name: "Amount" }).fill("12000");
  await sheet.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Misc", exact: true }).click();
  await sheet.getByRole("textbox", { name: "What for" }).fill("Diesel for the generator");
  await sheet.getByRole("checkbox", { name: /Farm overhead/ }).click();
  await sheet.getByRole("button", { name: "Save expense" }).click();
  await sheet.getByRole("button", { name: "Close", exact: true }).last().click();
  await expect(sheet).toHaveCount(0);

  const waiting = page.getByRole("region", { name: "On this phone" });
  await expect(waiting.getByText(/^Vet visit · /)).toBeVisible();
  await expect(waiting.getByText("Expense · ₦12,000 · Diesel for the generator")).toBeVisible();
});

test("the first tile's focus ring isn't cut off by the step panel", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  await page.goto("/expenses?add=1");
  const tile = page.getByRole("dialog").getByRole("radio").first();
  await expect(tile).toBeFocused();
  // Room between the tile and the nearest box that clips it, on every side; the ring is 3px wide
  const room = () =>
    tile.evaluate((el) => {
      let clip = el.parentElement;
      while (clip && getComputedStyle(clip).overflowX === "visible" && getComputedStyle(clip).overflowY === "visible") clip = clip.parentElement;
      const a = el.getBoundingClientRect();
      const b = clip!.getBoundingClientRect();
      return Math.min(a.left - b.left, a.top - b.top, b.right - a.right, b.bottom - a.bottom);
    });
  await expect.poll(room).toBeGreaterThanOrEqual(3);
});

test("a form taller than the screen scrolls inside the sheet, with nothing cut off", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await signIn(page, E2E.manager.email, E2E.manager.password);
  await page.goto("/expenses?add=1");
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  const save = sheet.getByRole("button", { name: "Save expense" });
  // Scroll the sheet to its end, then measure how much of Save any clipping box between them still hides
  const hidden = () =>
    save.evaluate((el) => {
      let scroller = el.parentElement;
      while (scroller && getComputedStyle(scroller).overflowY !== "auto") scroller = scroller.parentElement;
      scroller!.scrollTop = scroller!.scrollHeight;
      const button = el.getBoundingClientRect();
      let worst = 0;
      for (let clip = el.parentElement; clip; clip = clip.parentElement) {
        if (getComputedStyle(clip).overflowY === "visible") continue;
        const box = clip.getBoundingClientRect();
        worst = Math.max(worst, button.bottom - box.bottom, box.top - button.top);
        if (clip === scroller) break;
      }
      return Math.round(worst);
    });
  await expect.poll(hidden).toBeLessThanOrEqual(0);
});

test("Settings tags the categories recorded under Feed and Health", async ({ page }) => {
  await signIn(page, E2E.owner.email, E2E.owner.password);
  await page.goto("/settings/categories");
  await expect(page.getByRole("row", { name: /^Feed\b/ })).toContainText("Recorded under Feed");
  await expect(page.getByRole("row", { name: /^Medicine and vaccines/ })).toContainText("Recorded under Health");
  await expect(page.getByRole("row", { name: /^Vet visits/ })).toContainText("Recorded under Health");
  await expect(page.getByRole("row", { name: /^Litter/ })).not.toContainText("Recorded under");
});

test("Quick actions opens the picker, and Others adds an overhead expense on a phone @phone", async ({ page }) => {
  await signIn(page, E2E.manager.email, E2E.manager.password);
  // The tab bar's Quick actions button opens the sheet; its Add an expense row opens the picker
  await page.getByRole("button", { name: "Quick actions" }).click();
  await page.getByRole("dialog", { name: "Quick actions" }).getByRole("link", { name: "Add an expense" }).click();
  const sheet = page.getByRole("dialog", { name: /expense/i });
  await sheet.getByRole("radio", { name: /^Others/ }).click();
  await sheet.getByRole("textbox", { name: "Amount" }).fill("12000");
  await sheet.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Misc", exact: true }).click();
  await sheet.getByRole("textbox", { name: "What for" }).fill("Diesel for the generator");
  await sheet.getByRole("checkbox", { name: /Farm overhead/ }).click();
  await sheet.getByRole("button", { name: "Save expense" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Diesel for the generator/ })).toContainText("₦12,000");
});
