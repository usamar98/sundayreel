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
const originalBook = process.env.NEXT_PUBLIC_FAMILY_BOOK !== "0";
export const original: Catalog = {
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
    book: originalBook,
    offline: originalBook,
    replies: true,
    qr: true,
    restorations: 3,
    contributions: 20,
    timeline: originalBook,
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
export const proposedOffers: Catalog = {
  short: {
    ...original.short,
    name: "Essential",
    from: 60,
    notes: 2,
    revisions: 1,
    gift: true,
    contributions: 3,
  },
  family: {
    ...original.family,
    name: "Family",
    max: 20,
    from: 120,
    to: 180,
    revisions: 2,
    book: true,
    offline: false,
    timeline: false,
  },
  extended: {
    ...original.extended,
    name: "Legacy",
    dollars: 109,
    max: 50,
    from: 240,
    to: 360,
    notes: 15,
    revisions: 3,
  },
};
// Opt-in fixed runtimes. Do not mutate historical tiers or order snapshots.
export const cinemaOffers: Catalog = {
  short: {
    ...proposedOffers.short,
    name: "Portrait",
    dollars: 39.9,
    min: 5,
    max: 10,
    from: 90,
    to: 90,
    height: 1080,
  },
  family: {
    ...proposedOffers.family,
    name: "Family film",
    dollars: 54.9,
    from: 120,
    to: 120,
  },
  extended: {
    ...proposedOffers.extended,
    name: "Keepsake",
    dollars: 59.9,
    min: 12,
    max: 30,
    from: 180,
    to: 180,
    notes: 10,
  },
};
export const catalogVersion =
  process.env.NEXT_PUBLIC_CATALOG === "cinema"
    ? "cinema"
    : process.env.NEXT_PUBLIC_CATALOG === "2026"
      ? "2026"
      : "original";
export const cinemaPricing = catalogVersion === "cinema";
export const regionalPricing = catalogVersion !== "original";
export function defaultMarket(locale: string): Market {
  if (!cinemaPricing) return "US";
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
export const proposedPricing = catalogVersion === "2026";
export const offers = cinemaPricing
  ? cinemaOffers
  : proposedPricing
    ? proposedOffers
    : original;
export const enabled: Tier[] = regionalPricing
  ? ["short", "family", "extended"]
  : [
      "family",
      ...(process.env.NEXT_PUBLIC_SHORT === "1" ? ["short" as const] : []),
      ...(process.env.NEXT_PUBLIC_EXTENDED === "1"
        ? ["extended" as const]
        : []),
    ];
export const main = offers.family;
export const bookEnabled = (tier: Tier) => offers[tier].book;

// Specify optional regional amounts in minor units, never inferred from locale.
function cents(setting: string | undefined, fallback?: number) {
  if (!setting) return fallback;
  if (!/^[1-9]\d{2,6}$/.test(setting))
    throw Error("Invalid regional price configuration.");
  return Number(setting);
}
const regional: Record<
  Exclude<Market, "US">,
  Partial<Record<Tier, number | undefined>>
> = {
  CA: {
    short: cents(
      process.env.NEXT_PUBLIC_ESSENTIAL_CA_CENTS,
      cinemaPricing ? 5490 : undefined,
    ),
    family: cents(
      process.env.NEXT_PUBLIC_FAMILY_CA_CENTS,
      cinemaPricing ? 7490 : 8900,
    ),
    extended: cents(
      process.env.NEXT_PUBLIC_LEGACY_CA_CENTS,
      cinemaPricing ? 8290 : undefined,
    ),
  },
  DE: {
    short: cents(
      process.env.NEXT_PUBLIC_ESSENTIAL_DE_CENTS,
      cinemaPricing ? 3990 : undefined,
    ),
    family: cents(
      process.env.NEXT_PUBLIC_FAMILY_DE_CENTS,
      cinemaPricing ? 5490 : 6490,
    ),
    extended: cents(
      process.env.NEXT_PUBLIC_LEGACY_DE_CENTS,
      cinemaPricing ? 5990 : undefined,
    ),
  },
  AT: {
    short: cents(
      process.env.NEXT_PUBLIC_ESSENTIAL_AT_CENTS,
      cinemaPricing ? 3990 : undefined,
    ),
    family: cents(
      process.env.NEXT_PUBLIC_FAMILY_AT_CENTS,
      cinemaPricing ? 5490 : 6490,
    ),
    extended: cents(
      process.env.NEXT_PUBLIC_LEGACY_AT_CENTS,
      cinemaPricing ? 5990 : undefined,
    ),
  },
};
type Selection = { tier: Tier; market?: Market };
export function availableMarkets(tier: Tier): Market[] {
  return (["US", "CA", "DE", "AT"] as Market[]).filter(
    (m) => m === "US" || (regionalPricing && !!regional[m][tier]),
  );
}
export function quote({ tier, market = "US" }: Selection): Quote {
  const amount =
    market === "US"
      ? Math.round(offers[tier].dollars * 100)
      : regionalPricing && regional[market]?.[tier];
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
  return order.terms ?? original[order.tier];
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
