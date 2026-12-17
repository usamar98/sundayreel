import { test } from "node:test";
import assert from "node:assert/strict";
process.env.NEXT_PUBLIC_CATALOG = "cinema";
for (const market of ["CA", "DE", "AT"])
  for (const key of ["ESSENTIAL", "FAMILY", "LEGACY"])
    delete process.env["NEXT_PUBLIC_" + key + "_" + market + "_CENTS"];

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
  const { schema, pageInfo } = await import("../lib/search");
  const { append, fitPace, details, requirements } =
    await import("../lib/timeline");
  assert.deepEqual(enabled, ["short", "family", "extended"]);
  for (const locale of ["en-US", "de-DE", "de-AT", "en-CA"] as const) {
    const market = defaultMarket(locale);
    const prices =
      market === "US"
        ? [2900, 3900, 4500]
        : market === "CA"
          ? [5490, 7490, 8290]
          : [3990, 5490, 5990];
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
      assert.equal(q.amount, prices[i]);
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
      assert.equal(order.catalog, "cinema");
      assert.notEqual(order.terms, o);
      assert.equal(newOrder(p).id, order.id);
      assert.equal(activeTerms(p).to, o.to);
    }
  }
  assert.equal(orderTerms({ tier: "family" }).dollars, 69);
  assert.equal(orderTerms({ tier: "family" }).to, 150);
});
