// Public, read-only check. Inspect links without opening a draft or a checkout.
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const live = process.argv.includes("--live");
const baseURL = live
  ? "https://scenesofus.com"
  : process.env.BASE || "http://127.0.0.1:3210";
const dir = "tmp/pricing-" + (live ? "live" : "local");
const tiers = ["short", "family", "extended"];
const amounts = ["$29", "$39", "$45"];
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [path, width] of [
    ["/pricing", 1440],
    ["/pricing", 390],
    ["/", 1440],
    ["/de/preise", 390],
  ]) {
    const de = path.startsWith("/de");
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 930 },
      reducedMotion: "reduce",
      locale: de ? "de-DE" : "en-US",
    });
    page.setDefaultTimeout(15000);
    const response = await page.goto(path, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    expect(response.status()).toBe(200);
    const section = page.locator("#prices");
    await section.scrollIntoViewIfNeeded();
    const cards = section.locator(".editionChoice");
    await expect(cards).toHaveCount(3);
    const prices = cards.locator(".editionFigures b");
    await expect(prices).toHaveText(
      de ? ["39,90 €", "54,90 €", "59,90 €"] : amounts,
    );
    await expect(cards.locator(".editionFigures strong")).toHaveText([
      "1:30 min",
      "2:00 min",
      "3:00 min",
    ]);
    await page.evaluate(() => document.fonts.ready);
    await section
      .locator("img")
      .evaluateAll((images) =>
        Promise.all(images.map((image) => image.decode())),
      );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const file =
      dir + "/" + (path.split("/").pop() || "home") + "-" + width + ".png";
    await section.screenshot({ path: file });
    const select = section.locator("select");
    await expect(select).toHaveValue(de ? "DE" : "US");
    if (de) await select.selectOption("US");
    await expect(prices).toHaveText(de ? ["29 $", "39 $", "45 $"] : amounts);
    for (const [index, tier] of tiers.entries()) {
      await cards.nth(index).click();
      await expect(cards.nth(index).locator("input")).toBeChecked();
      await expect(section.locator(".editionAction a")).toHaveAttribute(
        "href",
        (de ? "/de" : "") + "/studio?edition=" + tier + "&market=US",
      );
    }
    console.log(response.url(), width, await prices.allTextContents(), file);
    await page.close();
  }
} finally {
  await browser.close();
}
