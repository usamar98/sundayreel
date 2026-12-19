import {
  analyticsEvents,
  names,
  type EventKey,
  type Attribution,
} from "./measurement";
import type { EventRow, Usage } from "./model";
export type Ledger = {
  amount: number;
  currency?: string;
  status: string;
  delivered?: number;
  scope: string;
  campaign: string;
  tier: string;
  at: number;
  market?: string;
  language?: string;
  occasion?: string;
  catalog?: string;
  attribution?: Attribution;
  funded?: number;
};
function total(rows: Ledger[]) {
  const gross = rows.reduce((a, b) => a + b.amount, 0);
  const refunds = rows.filter((v) => v.status === "refunded");
  const reversed = refunds.reduce((a, b) => a + b.amount, 0);
  return {
    gross: gross / 100,
    refunded: reversed / 100,
    net: (gross - reversed) / 100,
    orders: rows.length,
    refunds: refunds.length,
  };
}
function split<T>(rows: T[], key: (row: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const arr = groups.get(k) ?? [];
    arr.push(row);
    groups.set(k, arr);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}
const revenue = (rows: Ledger[]) =>
  Object.fromEntries(
    split(rows, (l) => (l.currency ?? "usd").toUpperCase()).map(
      ([currency, orders]) => [currency, total(orders)],
    ),
  );
const breakdown = (
  ledger: Ledger[],
  key: (row: Ledger) => string | undefined,
) =>
  Object.fromEntries(
    split(ledger, (row) => key(row) ?? "unavailable").map(([label, rows]) => [
      label,
      revenue(rows),
    ]),
  );
const divide = (n: number | null, d: number) =>
  d && n !== null ? n / d : null;
function costs(usage: Usage[], billedUSD?: number) {
  const known = usage.reduce((s, u) => s + (u.cost ?? 0), 0);
  return {
    knownUSD: known,
    totalUSD:
      usage.length && !usage.some((u) => u.cost === null)
        ? known
        : billedUSD !== undefined
          ? known + billedUSD
          : null,
    reconciledUSD: billedUSD,
    quantity: usage.reduce((s, u) => s + u.quantity, 0),
    unit: usage[0]?.unit,
    entries: usage.length,
  };
}
// Count each consenting browser once per step after its first public visit.
// Browsing examples, reading books and playing a preview are optional paths.
function landingReport(visitors: [string, EventRow[]][]) {
  const journeys = visitors.flatMap(([, events]) => {
    const first = events.findIndex((e) => e.event === "public_visit");
    if (first < 0) return [];
    const visit = events[first];
    const preview = events
      .slice(first)
      .find((e) => e.event === "preview_ready");
    return [
      {
        timeToPreview: preview ? preview.at - visit.at : undefined,
        device: visit.device ?? "unknown",
        language: visit.path
          ? visit.path.startsWith("/de")
            ? "de"
            : "en"
          : "unknown",
        campaign: visit.campaign || "unattributed",
        steps: new Set(events.slice(first).map((e) => e.event)),
      },
    ];
  });
  const steps = [
    "public_visit",
    "story_selected",
    "sample_play",
    "sample_complete",
    "scene_play",
    "album_demo",
    "album_turn",
    "reveal_demo",
    "landing_start",
    "sticky_start",
    "edition_start",
    "start",
    "first_upload",
    "memory_added",
    "preview_ready",
    "preview_played",
    "storyboard_completed",
    "checkout",
    "payment",
    "delivery",
  ] as const satisfies readonly EventKey[];
  const counts = (rows: typeof journeys) => {
    const timings = rows
      .flatMap((r) => (r.timeToPreview === undefined ? [] : [r.timeToPreview]))
      .sort((a, b) => a - b);
    const half = Math.floor(timings.length / 2);
    const median = timings.length
      ? timings.length % 2
        ? timings[half]
        : (timings[half - 1] + timings[half]) / 2
      : null;
    const reach = Object.fromEntries(
      steps.map((step) => [step, rows.filter((r) => r.steps.has(step)).length]),
    ) as Record<(typeof steps)[number], number>;
    return {
      ...reach,
      medianTimeToFirstPreviewMs: median,
      visitToPreview: divide(reach.preview_ready, reach.public_visit),
      visitToPurchase: divide(reach.payment, reach.public_visit),
      exampleCompletion: divide(
        rows.filter(
          (r) => r.steps.has("sample_play") && r.steps.has("sample_complete"),
        ).length,
        reach.sample_play,
      ),
    };
  };
  const by = (field: "device" | "language" | "campaign") =>
    Object.fromEntries(
      split(journeys, (r) => r[field]).map(([key, rows]) => [
        key,
        counts(rows),
      ]),
    );
  return {
    overall: counts(journeys),
    byDevice: by("device"),
    byLanguage: by("language"),
    byCampaign: by("campaign"),
  };
}
export function summarize(
  ledger: Ledger[],
  usage: Usage[],
  events: EventRow[],
  spend: number | null,
  billed: Record<string, number> = {},
) {
  // Keep the visitor cohort nested. A repeated visit or render does not create a new buyer.
  const stage = ["public_visit", "preview_ready", "checkout", "payment"];
  const visitors = split(
    events.filter((e) => !!e.journey),
    (e) => e.journey!,
  );
  const reach = stage.map(() => 0);
  for (const [, rows] of visitors) {
    let i = 0;
    for (const e of rows.sort((a, b) => a.at - b.at)) {
      if (e.event === stage[i]) reach[i++]++;
    }
  }
  const [views, previews, starts, orders] = reach;
  const unknownKinds = new Set(
    usage.filter((u) => u.cost === null).map((u) => u.kind),
  );
  // The operator can supply the combined invoice cost of unpriced entries
  // for each named operation in the report window. Never replace known charges.
  for (const [kind, value] of Object.entries(billed)) {
    if (!unknownKinds.has(kind) || !Number.isFinite(value) || value < 0)
      throw Error(
        "Reconcile only unpriced costs using nonnegative USD amounts.",
      );
    unknownKinds.delete(kind);
  }
  const unknown = [...unknownKinds].sort();
  const costByOperation = Object.fromEntries(
    split(usage, (u) => u.kind).map(([name, rows]) => [
      name,
      costs(rows, billed[name]),
    ]),
  );
  const revenueByCurrency = revenue(ledger);
  const totals = costs(usage);
  const actual =
    !unknown.length && usage.length
      ? totals.knownUSD + Object.values(billed).reduce((a, b) => a + b, 0)
      : null;
  const margin =
    actual !== null && Object.keys(revenueByCurrency).every((c) => c === "USD")
      ? (revenueByCurrency.USD?.net ?? 0) - actual
      : null;
  const counts = Object.fromEntries(
    analyticsEvents.map((name) => [
      name,
      events.filter((e) => e.event === name).length,
    ]),
  );
  return {
    landing: landingReport(visitors),
    spendUSD: spend,
    paidOrders: ledger.length,
    deliveredOrders: ledger.filter((r) => !!r.delivered && r.status === "paid")
      .length,
    refunds: ledger.filter((r) => r.status === "refunded").length,
    revenueByCurrency,
    revenueByBillingCountry: breakdown(ledger, (r) => r.market),
    revenueByFilmLanguage: breakdown(ledger, (r) => r.language),
    revenueByOccasion: breakdown(ledger, (r) => r.occasion),
    revenueByPackage: breakdown(
      ledger,
      (r) => (r.catalog ?? "original") + "/" + r.tier,
    ),
    revenueBySource: breakdown(ledger, (r) => r.attribution?.source),
    revenueByCampaign: breakdown(ledger, (r) => r.campaign || undefined),
    visitors: {
      distinctConsentingBrowsers: views,
      generatedPreview: previews,
      initiatedCheckout: starts,
      purchased: orders,
      visitorToPreview: divide(previews, views),
      previewToCheckout: divide(starts, previews),
      checkoutToPurchase: divide(orders, starts),
    },
    knownCostsUSD: totals.knownUSD,
    unknownCosts: unknown,
    actualCostsUSD: actual,
    costByOperation,
    terminalRenderFailures: usage.filter((u) => u.kind === "render_failure")
      .length,
    previewCostPerPaidBuyerUSD: divide(
      costByOperation.opening?.totalUSD ?? null,
      ledger.length,
    ),
    costPerPurchaseUSD: divide(spend, ledger.length),
    contributionMarginUSD: margin,
    afterAdvertisingUSD:
      margin !== null && spend !== null ? margin - spend : null,
    events: counts,
    eventTotals: Object.fromEntries(
      analyticsEvents.map((key) => [names[key as EventKey], counts[key]]),
    ),
  };
}
