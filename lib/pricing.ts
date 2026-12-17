// Shared read-only pricing rules. The server recalculates every checkout and
// signs off on entitlements by storing its own snapshot with the order.
export type Tier = "short" | "family" | "extended";
export type Currency = "usd" | "cad" | "eur";
export type Market = "US" | "CA" | "DE" | "AT";
export type Quote = { market: Market; amount: number; currency: Currency };
export type Terms = {
  name: string;
  dollars: number;
  min: number;
  max: number;
  from: number;
  to: number;
  notes: number;
  height: number;
  revisions: number;
  gift: boolean;
  vertical: boolean;
  book: boolean;
  offline: boolean;
  replies: boolean;
  qr: boolean;
  restorations: number;
  contributions: number;
  timeline: boolean;
};
type Catalog = Record<Tier, Terms>;
// Only orders predating stored terms use these limits. They cannot be
// selected for a new quote, even by a server with old project settings.
const unversionedTerms: Catalog = {
  short: {
    name: "Short film",
    dollars: 39,
    min: 4,
    max: 8,
    from: 45,
    to: 60,
    notes: 1,
    height: 720,
    revisions: 0,
    gift: false,
    vertical: false,
    book: false,
    offline: false,
    replies: false,
    qr: false,
    restorations: 0,
    contributions: 20,
    timeline: false,
  },
  family: {
    name: "Family documentary",
    dollars: 69,
    min: 8,
    max: 15,
    from: 90,
    to: 150,
    notes: 5,
    height: 1080,
    revisions: 1,
    gift: true,
    vertical: false,
    book: true,
    offline: true,
    replies: true,
    qr: true,
    restorations: 3,
    contributions: 20,
    timeline: true,
  },
  extended: {
    name: "Extended edition",
    dollars: 99,
    min: 15,
    max: 30,
    from: 180,
    to: 300,
    notes: 10,
    height: 1080,
    revisions: 2,
    gift: true,
    vertical: true,
    book: true,
    offline: true,
    replies: true,
    qr: true,
    restorations: 10,
    contributions: 20,
    timeline: true,
  },
};
// Web, checkout and the media worker all use this single catalog.
export const catalogVersion = "cinema";
export const offers: Catalog = {
  short: {
    name: "Portrait",
    dollars: 29,
    min: 5,
    max: 10,
    from: 90,
    to: 90,
    notes: 2,
    height: 1080,
    revisions: 1,
    gift: true,
    vertical: false,
    book: false,
    offline: false,
    replies: false,
    qr: false,
    restorations: 0,
    contributions: 3,
    timeline: false,
  },
  family: {
    name: "Family film",
    dollars: 39,
    min: 8,
    max: 20,
    from: 120,
    to: 120,
    notes: 5,
    height: 1080,
    revisions: 2,
    gift: true,
    vertical: false,
    book: true,
    offline: false,
    replies: true,
    qr: true,
    restorations: 3,
    contributions: 20,
    timeline: false,
  },
  extended: {
    name: "Keepsake",
    dollars: 45,
    min: 12,
    max: 30,
    from: 180,
    to: 180,
    notes: 10,
    height: 1080,
    revisions: 3,
    gift: true,
    vertical: true,
    book: true,
    offline: true,
    replies: true,
    qr: true,
    restorations: 10,
    contributions: 20,
    timeline: true,
  },
};
export const enabled: Tier[] = ["short", "family", "extended"];
export const main = offers.family;
export const bookEnabled = (tier: Tier) => offers[tier].book;

export function defaultMarket(locale: string): Market {
  return locale === "de-AT"
    ? "AT"
    : locale === "de-DE"
      ? "DE"
      : locale === "en-CA"
        ? "CA"
        : "US";
}
export function durationLabel(o: Terms) {
  return o.from === o.to ? String(o.to) : o.from + "–" + o.to;
}

// Regional prices are in minor units and are shared by all three editions.
const euros = { short: 3990, family: 5490, extended: 5990 };
const regional: Record<Exclude<Market, "US">, Record<Tier, number>> = {
  CA: { short: 5490, family: 7490, extended: 8290 },
  DE: euros,
  AT: euros,
};
type Selection = { tier: Tier; market?: Market };
export function availableMarkets(tier: Tier): Market[] {
  return (["US", "CA", "DE", "AT"] as Market[]).filter(
    (m) => m === "US" || !!regional[m][tier],
  );
}
export function quote({ tier, market = "US" }: Selection): Quote {
  const amount =
    market === "US"
      ? Math.round(offers[tier].dollars * 100)
      : regional[market]?.[tier];
  if (!amount) throw Error("Price unavailable for this billing region.");
  return {
    market,
    currency: market === "US" ? "usd" : market === "CA" ? "cad" : "eur",
    amount,
  };
}
export function money(
  amount: number,
  currency: Currency = "usd",
  locale = "en-US",
) {
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount / 100);
}
export function price(
  tier: Tier = "family",
  market: Market = "US",
  locale = "en-US",
) {
  const q = quote({ tier, market });
  return money(q.amount, q.currency, locale);
}
type Purchase = { tier: Tier; terms?: Terms; status: string };
export function orderTerms(order: Pick<Purchase, "tier" | "terms">) {
  // Orders from before versioning always retain the original package limits.
  return order.terms ?? unversionedTerms[order.tier];
}
export function activeTerms(p: {
  draft: Selection;
  orders: readonly Purchase[];
}): Terms {
  const saved = p.orders.find(
    (o) => o.status === "paid" || o.status === "pending",
  );
  return saved ? orderTerms(saved) : offers[p.draft.tier];
}
export function planName(name: string, locale: string) {
  if (!locale.startsWith("de")) return name;
  return (
    (
      {
        Portrait: "Porträt",
        "Family film": "Familienfilm",
        Keepsake: "Erinnerungsfilm",
        "Short film": "Kurzfilm",
        "Family documentary": "Familiendokumentation",
        "Extended edition": "Langfassung",
      } as Record<string, string>
    )[name] ?? name
  );
}
