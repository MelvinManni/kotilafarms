// Screenshots of the key screens at phone and laptop widths; runs only with SCREENSHOTS=1
import { test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { signIn } from "./helpers";

const OUT = process.env.SCREENSHOTS_DIR ?? "test-results/screens";
const SIZES = [{ name: "phone", width: 375, height: 812 }, { name: "laptop", width: 1280, height: 800 }];
const PAGES = ["/sign-in", "/today", "/sets", "/expenses?add=1", "/sales", "/sales/buyers", "/health", "/feed", "/reports/weekly"];

test.skip(process.env.SCREENSHOTS !== "1", "set SCREENSHOTS=1 to take screenshots");

for (const size of SIZES) {
  test(`screens at ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto("/sign-in");
    await page.screenshot({ path: `${OUT}/sign-in-${size.name}.png`, fullPage: true });
    await signIn(page, E2E.owner.email, E2E.owner.password);
    for (const path of PAGES.slice(1)) {
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.locator("h1").first().waitFor();
      // Let data arrive and open animations end, so nothing is caught loading or half faded in
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished)));
      await page.screenshot({ path: `${OUT}/${path.replace(/[/?=]/g, "-").replace(/^-/, "")}-${size.name}.png`, fullPage: true });
    }
  });
}
