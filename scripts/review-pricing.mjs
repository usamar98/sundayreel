// Public, read-only check. Inspect form data without opening a draft or a checkout.
import { chromium, expect } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";

const live = process.argv.includes("--live");
const baseURL = live
  ? "https://scenesofus.com"
  : process.env.BASE || "http://127.0.0.1:3210";
const dir = "tmp/pricing-" + (live ? "live" : "local");
const tiers = ["short", "family", "extended"];
const { per10000EUR: rates } = JSON.parse(
  await readFile(new URL("../lib/price-rates.json", import.meta.url), "utf8"),
);
const regions = { US: "usd", CA: "cad", DE: "eur", AT: "eur" };
const usd = [29, 39, 59];
const converted = (base, currency) =>
  Math.round((base * 100 * rates[currency]) / rates.usd);
function amounts(market, locale) {
  const currency = regions[market];
  return usd.map((base) => {
    const cents = converted(base, currency);
    return (cents / 100).toLocaleString(locale, {
      currency,
      style: "currency",
      minimumFractionDigits: cents % 100 ? 2 : 0,
    });
  });
}
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [path, width, locale] of [
    ["/pricing", 1440, "en-US"],
    ["/pricing", 390, "en-US"],
    ["/", 1440, "en-US"],
    ["/de", 1440, "de-DE"],
    ["/de/preise", 390, "de-DE"],
    ["/pricing", 320, "en-CA"],
    ["/de/preise", 1024, "de-AT"],
  ]) {
    const de = path.startsWith("/de");
    const region = locale.slice(3);
    const currency = regions[region];
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 930 },
      reducedMotion: "reduce",
      locale,
    });
    page.setDefaultTimeout(15000);
    const response = await page.goto(path, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    expect(response.status()).toBe(200);
    const section = page.locator("#prices");
    await expect(section).toHaveAttribute(
      "action",
      (de ? "/de/studio" : "/studio") +
        (path === "/" || path === "/de" ? "#guide" : ""),
    );
    await expect(section).toHaveAttribute("method", "get");
    await expect(section.locator('button[type="submit"]')).toBeVisible();
    await section.scrollIntoViewIfNeeded();
    const cards = section.locator(".editionChoice");
    await expect(cards).toHaveCount(3);
    const prices = cards.locator(".editionFigures b");
    await expect(prices).toHaveText(amounts(region, locale));
    const schema = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts.flatMap((s) => JSON.parse(s.textContent)["@graph"] ?? []),
      );
    const listings = schema
      .filter((node) => ["Product", "Service"].includes(node["@type"]))
      .flatMap((node) => node.offers);
    expect(listings.map((o) => [o.price, o.priceCurrency])).toEqual(
      usd.map((n) => [
        (converted(n, currency) / 100).toFixed(2),
        currency.toUpperCase(),
      ]),
    );
    await expect(cards.locator(".editionFigures strong")).toHaveText(
      locale.startsWith("de")
        ? ["30 Sek.", "1 Min.", "2 Min."]
        : ["30 sec", "1 min", "2 min"],
    );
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
    await expect(select).toHaveValue(region);
    for (const market of Object.keys(regions)) {
      await select.selectOption(market);
      await expect(prices).toHaveText(amounts(market, locale));
      const base = cards.locator(".editionCost small");
      if (market === "US") await expect(base).toHaveCount(0);
      else
        await expect(base).toHaveText(
          usd.map(
            (n) =>
              (de ? "Basis " : "Base ") +
              (locale === "de-DE" ? n + " USD" : "USD " + n),
          ),
        );
      expect(
        await cards.evaluateAll((nodes) =>
          nodes.every((node) => node.scrollWidth <= node.clientWidth + 2),
        ),
      ).toBe(true);
      if (path === "/pricing" && market === "CA") {
        await cards.nth(1).click();
        await section.screenshot({ path: dir + "/canada-" + width + ".png" });
      }
      for (const [index, tier] of tiers.entries()) {
        await cards.nth(index).click();
        await expect(cards.nth(index).locator("input")).toBeChecked();
        await expect(cards.nth(index)).toHaveAttribute("data-picked", "true");
        expect(
          await section.evaluate((form) =>
            Object.fromEntries(new FormData(form)),
          ),
        ).toEqual({ edition: tier, market });
      }
      console.log(
        response.url(),
        width,
        market,
        await prices.allTextContents(),
      );
    }
    console.log("Screenshot", file);
    await page.close();
  }
} finally {
  await browser.close();
}
