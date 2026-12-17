import { test } from "node:test";
import assert from "node:assert/strict";
import rates from "../lib/price-rates.json";
import { readRates } from "../scripts/refresh-prices";
// Even installations that selected the former test catalog must use
// the published price list for new draft quotes and product metadata.
process.env.NEXT_PUBLIC_CATALOG = "2026";

test("rate refresh requires both currencies and one valid reference date", () => {
  const feed = `<Cube time='${rates.date}'>
    <Cube currency='USD' rate='1.0711'/>
    <Cube currency="CAD" rate="1.5465"/>
  </Cube>`;
  assert.deepEqual(readRates(feed).per10000EUR, {
    usd: 10711,
    cad: 15465,
    eur: 10000,
  });
  assert.throws(() => readRates(feed.replace("CAD", "JPY")));
  assert.throws(() => readRates(feed.replace("1.0711", "0")));
  assert.throws(() => readRates(feed.replace("1.5465", "NaN")));
  assert.throws(() => readRates(feed.replace(rates.date, "2000-01-01")));
  assert.throws(() => readRates(feed + feed));
});

test("all cinema editions use exact minor units, feasible timing, localized metadata and frozen purchases", async () => {
  const {
    quote,
    price,
    defaultMarket,
    enabled,
    offers,
    orderTerms,
    activeTerms,
  } = await import("../lib/pricing");
  const { project, newOrder } = await import("../lib/projects");
  const { checkoutPricing } = await import("../lib/commerce");
  const { schema, pageInfo } = await import("../lib/search");
  const { append, fitPace, details, requirements } =
    await import("../lib/timeline");
  assert.deepEqual(enabled, ["short", "family", "extended"]);
  for (const locale of ["en-US", "de-DE", "de-AT", "en-CA"] as const) {
    const market = defaultMarket(locale);
    const fx = rates.per10000EUR;
    assert.ok(
      pageInfo("/pricing", locale).description.includes(
        price("short", market, locale),
      ),
    );
    const products = schema("/pricing", locale)["@graph"].filter(
      (v) =>
        typeof v === "object" &&
        v !== null &&
        "@type" in v &&
        v["@type"] === "Product",
    );
    for (const [i, tier] of enabled.entries()) {
      const p = project();
      p.draft = { ...p.draft, tier, market, name: "Mama" };
      const o = offers[tier];
      const q = quote(p.draft);
      // Check parity to half a local cent without repeating the quote formula.
      const base = [2900, 3900, 4500][i];
      assert.equal(quote({ tier }).amount, base);
      assert.ok(Number.isSafeInteger(q.amount));
      assert.ok(
        Math.abs(q.amount * fx.usd - base * fx[q.currency]) <= fx.usd / 2,
      );
      assert.equal(
        q.currency,
        market === "CA" ? "cad" : market === "US" ? "usd" : "eur",
      );
      const product = products[i] as {
        offers: { price: string; priceCurrency: string };
      };
      assert.equal(product.offers.price, (q.amount / 100).toFixed(2));
      assert.equal(product.offers.priceCurrency, q.currency.toUpperCase());
      for (let n = 0; n < o.min; n++)
        p.draft = append(p.draft, "photo-" + n, "The Sunday walk.");
      p.draft = fitPace(p.draft, o) ?? p.draft;
      p.draft.scenes.at(-1)!.chapter = "Dedication";
      for (const s of p.draft.scenes) s.approved = true;
      assert.equal(details(p.draft).seconds, [90, 120, 180][i]);
      assert.deepEqual(requirements(p.draft), []);
      const order = newOrder(p);
      assert.equal(order.amount, q.amount);
      const stripe = checkoutPricing(order, locale.startsWith("de"));
      assert.equal(stripe.adaptive_pricing.enabled, false);
      assert.equal(stripe.line_items.length, 1);
      const item = stripe.line_items[0];
      assert.equal(item.quantity, 1);
      assert.equal(item.price_data.unit_amount, q.amount);
      assert.equal(item.price_data.currency, q.currency);
      assert.equal(order.catalog, "cinema");
      assert.notEqual(order.terms, o);
      assert.equal(newOrder(p).id, order.id);
      assert.equal(activeTerms(p).to, o.to);
    }
  }
  assert.equal(orderTerms({ tier: "family" }).dollars, 69);
  assert.equal(orderTerms({ tier: "family" }).to, 150);
});
