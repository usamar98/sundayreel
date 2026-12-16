// Use only the second, isolated local review instance with proposed packages enabled.
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const baseURL = "http://127.0.0.1:3211";
await mkdir("docs/qa/proposed", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const [locale, market, amount] of [
    ["en", "US", "$69"],
    ["en", "CA", "CA$89"],
    ["de", "DE", "64,90"],
    ["de", "AT", "64,90"],
  ]) {
    const de = locale === "de",
      p = await b.newPage({
        baseURL,
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
      });
    p.setDefaultTimeout(35000);
    await p.goto(de ? "/de/preise" : "/pricing", {
      waitUntil: "networkidle",
      timeout: 90000,
    });
    const plans = p.locator(".offerList article");
    await expect(plans).toHaveCount(3);
    await expect(plans.nth(0)).toContainText("Essential");
    await expect(plans.nth(2)).toContainText("Legacy");
    await p
      .getByLabel(de ? /Rechnungsland/ : /Billing region/)
      .selectOption(market);
    const family = plans
      .filter({ hasText: "Family" })
      .filter({ hasText: de ? "Empfohlen" : "Recommended" });
    await expect(family.locator(".price")).toContainText(amount);
    await p.screenshot({
      path: "docs/qa/proposed/" + market + ".png",
      fullPage: true,
    });
    await family
      .locator("a[href*='edition=family']")
      .first()
      .click({ timeout: 90000 });
    await p.waitForURL((url) => url.pathname.endsWith("/studio"));
    const consent = p.getByRole("textbox").first();
    await consent.fill("Review");
    const saved = await p.waitForResponse(
      (r) => r.url().endsWith("/api/save") && r.request().method() === "POST",
    );
    expect(saved.status()).toBe(200);
    const { draft } = await saved.json();
    expect([draft.market, draft.tier]).toEqual([market, "family"]);
    expect(draft.language).toBe(locale);
    console.log(locale, market, amount, "Family quote and draft OK");
    await p.close();
  }
} finally {
  await b.close();
}
