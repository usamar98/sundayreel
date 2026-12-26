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
      const base = [2900, 3900, 5900][i];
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
      assert.equal(details(p.draft).seconds, [30, 60, 120][i]);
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
      assert.equal(order.catalog, "cinema-v2");
      assert.notEqual(order.terms, o);
      assert.equal(newOrder(p).id, order.id);
      assert.equal(activeTerms(p).to, o.to);
    }
  }
  assert.equal(orderTerms({ tier: "family" }).dollars, 69);
  assert.equal(orderTerms({ tier: "family" }).to, 150);
});

test("cinema orders keep their original running time and amount across the catalog change", async () => {
  const { offers, activeTerms, quote } = await import("../lib/pricing");
  const { project, newOrder, settle } = await import("../lib/projects");
  const { checkoutPricing } = await import("../lib/commerce");
  const { append, fitPace, projectRequirements } =
    await import("../lib/timeline");
  for (const [tier, dollars, seconds] of [
    ["short", 29, 90],
    ["family", 39, 120],
    ["extended", 45, 180],
  ] as const) {
    const p = project();
    const terms = { ...offers[tier], dollars, from: seconds, to: seconds };
    p.draft = { ...p.draft, name: "Dad", tier };
    for (let i = 0; i < terms.min; i++)
      p.draft = append(p.draft, "photo-" + i, "Sunday at the lake.");
    p.draft = fitPace(p.draft, terms) ?? p.draft;
    p.draft.scenes.at(-1)!.chapter = "Dedication";
    for (const scene of p.draft.scenes) scene.approved = true;
    assert.ok(projectRequirements(p).some((line) => line.includes("pace")));
    const prior = newOrder(p);
    Object.assign(prior, { catalog: "cinema", amount: dollars * 100, terms });
    const item = checkoutPricing(newOrder(p), false).line_items[0];
    assert.equal(item.price_data.unit_amount, dollars * 100);
    assert.deepEqual(projectRequirements(p), []);
    assert.ok(settle(p, prior.id, "paid", dollars * 100, "usd"));
    assert.equal(activeTerms(p).to, seconds);
    assert.deepEqual(projectRequirements(p), []);
    if (tier === "extended") assert.equal(quote({ tier }).amount, 5900);
  }
});

test("short films fit all photo counts without truncating the opening or speech", async () => {
  const { offers, enabled } = await import("../lib/pricing");
  const { append, empty, timeline, fitPace, draftSchema, requirements } =
    await import("../lib/timeline");
  for (const tier of enabled) {
    const terms = offers[tier];
    for (let count = terms.min; count <= terms.max; count++) {
      let draft = empty();
      draft.tier = tier;
      draft.name = "Mom";
      for (let i = 0; i < count; i++)
        draft = append(draft, "photo-" + i, "Sunday.");
      draft.scenes.at(-1)!.chapter = "Dedication";
      const fitted = fitPace(draft, terms) ?? draft;
      assert.ok(draftSchema.safeParse(fitted).success);
      const cuts = timeline(fitted);
      assert.equal(cuts[0].end, 15);
      assert.equal(cuts.at(-1)!.end, terms.to);
      fitted.scenes.forEach((s) => (s.approved = true));
      assert.deepEqual(requirements(fitted), []);
      const voice = fitted.scenes[1];
      voice.voice = "recorded";
      voice.audioLength = 15;
      if (tier === "short") {
        assert.equal(fitPace(fitted, terms), undefined);
        assert.equal(timeline(fitted)[1].length, 15);
        assert.ok(requirements(fitted).some((line) => line.includes("pace")));
      }
    }
  }
});
