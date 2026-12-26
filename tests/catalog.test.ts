import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { per10000EUR as fx } from "../lib/price-rates.json";

const familyCAD = Math.round((3900 * fx.cad) / fx.usd);
const familyEUR = Math.round((3900 * fx.eur) / fx.usd);

// Simulate an old deployment with a stale catalog, disabled editions and
// regional price overrides. They must have no effect on new orders.
process.env.NEXT_PUBLIC_CATALOG = "original";
process.env.NEXT_PUBLIC_SHORT = "0";
process.env.NEXT_PUBLIC_EXTENDED = "0";
process.env.NEXT_PUBLIC_FAMILY_BOOK = "0";
process.env.NEXT_PUBLIC_ESSENTIAL_CA_CENTS = "5500";
process.env.NEXT_PUBLIC_LEGACY_DE_CENTS = "invalid";
process.env.NEXT_PUBLIC_FAMILY_CA_CENTS = "8900";
process.env.NEXT_PUBLIC_FAMILY_DE_CENTS = "6490";
process.env.NEXT_PUBLIC_FAMILY_AT_CENTS = "6490";
process.env.ENABLE_GROUP_GIFTING = "1";

test("old pricing settings cannot change new quotes, entitlements or checkout", async () => {
  const {
    offers,
    enabled,
    activeTerms,
    quote,
    price,
    orderTerms,
    planName,
    assetCapacity,
  } = await import("../lib/catalog");
  const { newOrder, project, settle } = await import("../lib/projects");
  const { selectionAllowed } = await import("../lib/timeline");
  assert.deepEqual(enabled, ["short", "family", "extended"]);
  assert.equal(assetCapacity(offers.short, true), 65);
  assert.equal(assetCapacity(offers.family), 65);
  assert.equal(assetCapacity(offers.extended), 65);
  assert.equal(assetCapacity(offers.extended, true), 68);
  assert.deepEqual(
    enabled.map((k) => {
      const o = offers[k];
      return [
        o.name,
        o.dollars,
        o.from,
        o.to,
        o.max,
        o.notes,
        o.revisions,
        o.restorations,
        o.gift,
        o.book,
        o.replies,
        o.offline,
        o.vertical,
      ];
    }),
    [
      ["Portrait", 29, 30, 30, 10, 2, 1, 0, true, false, false, false, false],
      [
        "Family film",
        39,
        60,
        60,
        20,
        5,
        2,
        3,
        true,
        true,
        true,
        false,
        false,
      ],
      ["Keepsake", 59, 120, 120, 30, 10, 3, 10, true, true, true, true, true],
    ],
  );
  assert.equal(quote({ tier: "family", market: "CA" }).amount, familyCAD);
  assert.equal(quote({ tier: "family", market: "DE" }).amount, familyEUR);
  assert.equal(quote({ tier: "family", market: "AT" }).amount, familyEUR);
  assert.match(price("family", "DE", "de-DE"), /^\d+(,\d\d)?\s*€$/);
  assert.match(price("family", "CA", "en-US"), /^CA\$\d+(\.\d\d)?$/);
  assert.equal(
    planName("Family documentary", "de-AT"),
    "Familiendokumentation",
  );
  const p = project();
  p.draft.market = "AT";
  const order = newOrder(p);
  assert.equal(order.amount, familyEUR);
  assert.equal(order.currency, "eur");
  assert.equal(order.catalog, "cinema-v2");
  assert.equal(newOrder(p).id, order.id);
  assert.throws(() => settle(p, order.id, "paid", familyEUR, "usd"));
  assert.throws(() => settle(p, order.id, "paid", familyEUR + 1, "eur"));
  assert.ok(settle(p, order.id, "paid", familyEUR, "eur"));
  assert.ok(!settle(p, order.id, "paid", familyEUR, "eur"));
  assert.equal(p.jobs.length, 1);
  assert.ok(!selectionAllowed(p, { ...p.draft, market: "US" }));
  assert.ok(!selectionAllowed(p, { ...p.draft, tier: "extended" }));
  assert.equal(activeTerms(p).revisions, 2);
  assert.notEqual(order.terms, offers.family);
  assert.equal(orderTerms({ tier: "extended" }).dollars, 99);
  assert.equal(orderTerms({ tier: "family" }).max, 15);
  const older = project();
  older.orders = [
    {
      ...order,
      terms: undefined,
      market: undefined,
      currency: undefined,
      catalog: undefined,
    },
  ];
  assert.equal(activeTerms(older).revisions, 1);
  assert.equal(activeTerms(older).from, 90);
  assert.ok(selectionAllowed(older, older.draft));
  // A receipt that was already issued keeps its amount and its exact terms.
  const snapshot = { ...orderTerms({ tier: "family" }) };
  const pending = project();
  const receipt = newOrder(pending);
  receipt.catalog = "original";
  receipt.terms = snapshot;
  receipt.amount = 6900;
  assert.deepEqual(activeTerms(pending), snapshot);
  assert.equal(newOrder(pending).amount, 6900);
  assert.ok(settle(pending, receipt.id, "paid", 6900, "usd"));
  assert.deepEqual(activeTerms(pending), snapshot);
  assert.ok(settle(p, order.id, "refunded", familyEUR, "eur"));
  assert.equal(p.jobs[0].status, "cancelled");
});

test("a pending regional checkout keeps its original currency and amount", async () => {
  const { newOrder, project, settle } = await import("../lib/projects");
  const { checkoutPricing } = await import("../lib/commerce");
  const p = project();
  p.draft.market = "CA";
  const pending = newOrder(p);
  pending.amount = 7490;
  const line = checkoutPricing(newOrder(p), true).line_items[0].price_data;
  assert.equal(line.unit_amount, 7490);
  assert.equal(line.currency, "cad");
  assert.ok(settle(p, pending.id, "paid", 7490, "cad"));
});

test("all film editions can reach valid timing without editing locked shots", async () => {
  const { offers, enabled } = await import("../lib/catalog");
  const { append, empty, fitPace, requirements, details } =
    await import("../lib/timeline");
  for (const tier of enabled)
    for (const count of [offers[tier].min, offers[tier].max]) {
      let d = empty();
      d.tier = tier;
      d.name = "A Sunday";
      for (let i = 0; i < count; i++) d = append(d, "photo-" + i, "One line");
      d.scenes[1].locked = true;
      d.scenes.at(-1)!.chapter = "Dedication";
      const fixed = fitPace(d, offers[tier]) ?? d;
      assert.equal(fixed.scenes[1].hold, d.scenes[1].hold);
      assert.ok(
        details(fixed).seconds >= offers[tier].from &&
          details(fixed).seconds <= offers[tier].to,
      );
      fixed.scenes.forEach((s) => (s.approved = true));
      assert.deepEqual(requirements(fixed), []);
    }
});

test("funded checkout charges the remainder once and refunds the whole test contribution", async () => {
  const { local } = await import("../lib/db");
  if (!local) return;
  const { project, newOrder, settle } = await import("../lib/projects");
  const { selectionAllowed } = await import("../lib/timeline");
  const p = project();
  p.draft.market = "CA";
  p.funds = [
    {
      id: "cleared",
      amount: 3400,
      currency: "cad",
      state: "cleared",
      at: Date.now(),
    },
    {
      id: "waiting",
      amount: 500,
      currency: "cad",
      state: "pending",
      at: Date.now(),
    },
  ];
  assert.ok(!selectionAllowed(p, { ...p.draft, market: "US" }, true));
  const first = newOrder(p);
  const balance = familyCAD - 3400;
  assert.equal(first.amount, balance);
  assert.equal(first.funded, 3400);
  assert.equal(p.funds[1].state, "cancelled");
  assert.equal(newOrder(p).id, first.id);
  assert.ok(settle(p, first.id, "paid", balance, "cad"));
  assert.ok(settle(p, first.id, "refunded", balance, "cad"));
  assert.equal(p.funds[0].state, "refunded");
});

test("local restoration produces real crops, preserves the source and requires approval", async () => {
  const { enhance } = await import("../lib/restoration");
  const { append, empty, validate } = await import("../lib/timeline");
  const input = await readFile("public/stills/1.webp"),
    before = Buffer.from(input);
  const fx = {
    auto: true,
    contrast: 5,
    exposure: 3,
    dust: true,
    upscale: true,
    sharpen: true,
    colorize: false,
    x: 50,
    y: 50,
  };
  for (const crop of ["portrait", "landscape"] as const) {
    const file = await enhance(input, { ...fx, crop });
    assert.ok(file.length > 1000);
    const image = await sharp(file).metadata();
    assert.equal(image.format, "jpeg");
    assert.ok(
      Math.abs(
        image.width / image.height - (crop === "portrait" ? 0.8 : 16 / 9),
      ) < 0.01,
    );
    assert.equal(image.exif, undefined);
  }
  assert.deepEqual(input, before);
  const draft = append(empty(), "copy", "A Sunday");
  const restored = {
    kind: "photo" as const,
    format: "image/jpeg",
    seconds: 0,
    id: "copy",
    restoration: { base: "base", hash: "abc", approved: false },
  };
  assert.ok(!validate(draft, [restored]));
  restored.restoration.approved = true;
  assert.ok(validate(draft, [restored]));
});
