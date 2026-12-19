import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attribution,
  consentAllowed,
  isVisibleEvent,
  safeVisitor,
} from "../lib/measurement";
import {
  publicPath,
  readConsent,
  saveConsent,
  conversion,
  eligible,
  claimConversions,
} from "../lib/measurement-server";
import { bridgeEnabled, browserConfig } from "../lib/pixel-bridge";
import { metaEvent } from "../lib/commerce";
import { newOrder, project, settle } from "../lib/projects";
import { summarize, type Ledger } from "../lib/metrics";
import type { EventRow, Usage } from "../lib/model";

const visitor = "22222222-3333-4444-8888-555555555555";
const choice = readConsent(new Headers(), {
  consent: true,
  visitor,
  attribution: {
    source: "instagram",
    medium: "paid_social",
    campaign: "party",
    content: "private text",
  },
});

test("consent forbids arbitrary data, private pages and fabricated financial events", () => {
  assert.equal(consentAllowed(new Headers(), "true"), false);
  for (const header of ["dnt", "sec-gpc"]) {
    const prefs = readConsent(new Headers({ [header]: "1" }), {
      visitor,
      consent: true,
      campaign: "party",
      attribution: { source: "meta" },
    });
    assert.deepEqual(prefs, {
      consent: false,
      campaign: "",
      journey: undefined,
      attribution: undefined,
    });
  }
  assert.equal(choice.campaign, "party");
  assert.equal(choice.attribution?.source, "instagram");
  assert.equal(choice.attribution?.medium, "paid_social");
  assert.equal(choice.attribution?.content, undefined);
  assert.match(choice.journey!, /^[0-9a-f]{64}$/);
  assert.equal(safeVisitor("user@example.invalid"), undefined);
  assert.equal(
    JSON.stringify(
      attribution({
        campaign: "Name",
        source: "/gift",
        medium: "sensitive",
        birthday: "secret",
      }),
    ),
    "{}",
  );
  for (const path of [
    "/studio",
    "/de/geschenk",
    "/de/mitmachen",
    "/api/media",
    "/de/fortsetzen",
    "/?id=1",
    "/examples/memory-book#private",
    "/gift",
    "__proto__",
  ]) {
    assert.equal(publicPath(path), undefined);
  }
  assert.equal(publicPath("/de/beispiele"), "/de/beispiele");
  assert.equal(publicPath("/examples/memory-book"), "/examples/memory-book");
  for (const name of [
    "payment",
    "delivery",
    "checkout",
    "recipient_reply",
    "photo_uploaded",
    "unknown",
  ])
    assert.equal(isVisibleEvent(name), false);
});

test("charged amount, currency and opaque ID match across server and browser exactly once", () => {
  const p = project();
  p.email = "private@example.invalid";
  saveConsent(p, choice);
  const o = newOrder(p);
  o.amount = 6490;
  o.currency = "eur";
  assert.deepEqual(claimConversions(p, choice.journey), []);
  assert.equal(settle(p, o.id, "paid", 6490, "eur"), true);
  assert.equal(settle(p, o.id, "paid", 6490, "eur"), false);
  assert.equal(p.jobs.length, 1);
  assert.equal(eligible(p, o), true);
  assert.deepEqual(claimConversions(p, "other"), []);
  const [receipt] = claimConversions(p, choice.journey);
  assert.deepEqual(receipt, conversion(o));
  const meta = metaEvent(choice.journey!, o);
  assert.equal(receipt.name, "Purchase");
  assert.equal(meta.event_id, receipt.id);
  assert.equal(meta.custom_data.currency, "EUR");
  assert.equal(meta.custom_data.value, 64.9);
  for (const privateValue of [
    p.id,
    p.email,
    o.id,
    o.event,
    choice.journey!,
    visitor,
  ]) {
    assert.ok(!JSON.stringify([meta, receipt]).includes(privateValue));
  }
  assert.deepEqual(claimConversions(p, choice.journey), []);
  assert.equal(eligible(p, { ...o, paid: Date.now() - 86400001 }), false);
  assert.equal(eligible({ ...p, demo: true }, o), false);
  assert.equal(eligible(p, { ...o, status: "refunded" }), false);
  saveConsent(p, readConsent(new Headers(), { consent: false }));
  assert.equal(eligible(p, o), false);
  assert.equal(p.journey, undefined);
  assert.equal(p.campaign, "");
  saveConsent(p, choice);
  assert.equal(eligible(p, o), false);
});

test("the measurement iframe requires configuration, opt-in and same-site embedding", () => {
  const malicious = browserConfig({
    GA4_MEASUREMENT_ID: 'G-x"><script>',
    GOOGLE_ADS_ID: "AW-123456",
    META_TOKEN: "private",
  });
  assert.equal(JSON.stringify(malicious), "{}");
  const previous = { ...process.env };
  try {
    process.env.NEXT_PUBLIC_PIXELS = "1";
    process.env.VERIFIED_BRAND = "1";
    process.env.REEL_MODE = "cloud";
    const h = new Headers({
      "sec-fetch-dest": "iframe",
      "sec-fetch-site": "same-origin",
      cookie: "reel-opt-in=1",
    });
    assert.equal(bridgeEnabled(h), true);
    for (const [header, value] of [
      ["sec-fetch-site", "cross-site"],
      ["sec-fetch-dest", "document"],
      ["cookie", "reel-opt-in=10"],
      ["sec-gpc", "1"],
      ["dnt", "1"],
    ]) {
      const invalid = new Headers(h);
      invalid.set(header, value);
      assert.equal(bridgeEnabled(invalid), false);
    }
    process.env.REEL_MODE = "local";
    assert.equal(bridgeEnabled(h), false);
  } finally {
    for (const key of ["NEXT_PUBLIC_PIXELS", "VERIFIED_BRAND", "REEL_MODE"]) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});

test("the private report separates currencies, missing costs, refunds and nested visitors", () => {
  const first: Ledger = {
    amount: 6900,
    status: "paid",
    scope: "test",
    campaign: "party",
    tier: "family",
    language: "en",
    market: "US",
    occasion: "birthday",
    at: 1,
    delivered: 2,
  };
  const reversed = { ...first, status: "refunded", delivered: undefined };
  const second = {
    ...first,
    amount: 6490,
    market: "AT",
    currency: "eur",
    language: "de",
  };
  const usage: Usage = {
    scope: "test",
    campaign: "party",
    kind: "opening",
    at: 1,
    quantity: 5,
    unit: "worker seconds",
    price: 0.01,
    cost: 0.05,
  };
  const event = (journey: string, event: string, at: number): EventRow => ({
    journey,
    event,
    at,
    scope: "test",
    campaign: "party",
  });
  const events = [
    event("a", "public_visit", 1),
    event("b", "public_visit", 1),
    event("a", "public_visit", 2),
    event("a", "preview_ready", 3),
    event("a", "checkout", 4),
    event("a", "payment", 5),
    event("b", "checkout", 4),
    event("c", "payment", 5),
  ];
  const stats = summarize([first, reversed, second], [usage], events, null);
  assert.equal(stats.revenueByCurrency.EUR.net, 64.9);
  assert.equal(stats.revenueByCurrency.USD.net, 69);
  assert.equal(stats.revenueByBillingCountry.AT.EUR.net, 64.9);
  assert.equal(stats.revenueByFilmLanguage.en.USD.refunds, 1);
  assert.equal(stats.revenueByOccasion.birthday.USD.net, 69);
  assert.equal(stats.revenueByPackage["original/family"].USD.gross, 138);
  assert.equal(stats.contributionMarginUSD, null);
  assert.equal(stats.visitors.visitorToPreview, 0.5);
  assert.equal(stats.visitors.previewToCheckout, 1);
  assert.equal(stats.visitors.checkoutToPurchase, 1);
  assert.equal(stats.visitors.purchased, 1);
  assert.equal(stats.knownCostsUSD, 0.05);
  assert.equal(summarize([first], [usage], [], 10).afterAdvertisingUSD, 58.95);
  const unknown = summarize(
    [first],
    [usage, { ...usage, kind: "storage", cost: null, price: null }],
    [],
    null,
  );
  assert.deepEqual(unknown.unknownCosts, ["storage"]);
  assert.equal(unknown.contributionMarginUSD, null);
  assert.equal(unknown.costPerPurchaseUSD, null);
  assert.equal(unknown.visitors.visitorToPreview, null);
  const unpriced = { ...usage, kind: "storage", cost: null, price: null };
  const billed = summarize([first], [usage, unpriced], [], 10, { storage: 2 });
  assert.equal(billed.contributionMarginUSD, 66.95);
  assert.equal(billed.afterAdvertisingUSD, 56.95);
  assert.equal(billed.costByOperation.storage.reconciledUSD, 2);
  assert.throws(() => summarize([first], [usage], [], 10, { opening: 30 }));
  assert.throws(() => summarize([first], [unpriced], [], 10, { storage: -30 }));
});

test("homepage reporting counts consenting browsers, measures first previews and isolates public demos", () => {
  const row = (
    event: string,
    at: number,
    journey = "first",
    device: "mobile" | "desktop" = "mobile",
  ): EventRow => ({
    journey,
    device,
    event,
    at,
    scope: "paid",
    campaign: "party",
    path: device === "mobile" ? "/de" : "/",
  });
  const stats = summarize(
    [],
    [],
    [
      row("preview_ready", 100),
      row("public_visit", 10),
      row("public_visit", 22),
      row("sample_play", 27),
      row("sample_play", 28),
      row("sample_complete", 36),
      row("reveal_demo", 38),
      row("preview_ready", 999),
      row("public_visit", 15, "second", "desktop"),
      row("preview_ready", 165, "second", "desktop"),
      row("public_visit", 30, "third", "desktop"),
      row("payment", 6, ""),
      row("gift_opened", 8, ""),
    ],
    null,
  );
  assert.equal(stats.landing.byDevice.mobile.sample_play, 1);
  assert.equal(stats.landing.byLanguage.de.exampleCompletion, 1);
  assert.equal(stats.landing.overall.visitToPreview, 2 / 3);
  assert.equal(stats.landing.overall.visitToPurchase, 0);
  assert.equal(stats.landing.byCampaign.party.medianTimeToFirstPreviewMs, 120);
  assert.equal(stats.landing.byLanguage.en.medianTimeToFirstPreviewMs, 150);
  assert.equal(stats.landing.byLanguage.de.reveal_demo, 1);
  assert.equal(stats.landing.byLanguage.en.exampleCompletion, null);
  assert.equal(stats.paidOrders, 0);
  assert.equal(isVisibleEvent("reveal_demo"), true);
  assert.equal(isVisibleEvent("gift_opened"), false);
});
