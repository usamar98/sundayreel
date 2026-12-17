import { list } from "../lib/db";
import type { EventRow, Usage } from "../lib/model";
import { campaigns } from "../lib/catalog";
import { orderTerms } from "../lib/pricing";
import { summarize, type Ledger } from "../lib/metrics";
const arg = (name: string) =>
  process.argv.find((a) => a.startsWith("--" + name + "="))?.split("=")[1];
async function report() {
  const billed: Record<string, number> = {};
  for (const input of process.argv
    .slice(2)
    .filter((v) => v.startsWith("--usd-"))) {
    const parts = /^--usd-([a-z_]+)=(\d+(?:\.\d+)?)$/.exec(input);
    if (!parts || parts[1] in billed)
      throw Error(
        "Provide a single USD invoice amount for each unpriced operation.",
      );
    billed[parts[1]] = Number(parts[2]);
  }
  const familyTest = arg("experiment") === "family";
  const scope = arg("scope") ?? "paid",
    campaign = arg("campaign"),
    spend = arg("spend") ? Number(arg("spend")) : null;
  if (
    !["paid", "test", "demo"].includes(scope) ||
    (campaign && !campaigns.includes(campaign))
  )
    throw Error("Unknown report scope or campaign.");
  if (spend !== null && (!Number.isFinite(spend) || spend < 0))
    throw Error("Supply nonnegative ad spend in USD.");
  // Event and usage rows expire after 90 days. Never compare them with a longer order history.
  const retention = Date.now() - 90 * 86400000;
  const start = Math.max(
    retention,
    Date.parse(process.env.EXPERIMENT_START || "1970-01-01"),
  );
  if (!Number.isFinite(start)) throw Error("Check EXPERIMENT_START.");
  const rows = async <
    T extends { scope: string; campaign: string; at: number },
  >(
    kind: string,
  ) =>
    (await list<T>(kind))
      .map((r) => r.data)
      .filter(
        (r) =>
          r.scope === scope &&
          (!familyTest || campaigns.includes(r.campaign)) &&
          (!campaign || r.campaign === campaign) &&
          r.at >= start,
      );
  const [orders, usage, events] = await Promise.all([
    rows<Ledger>("ledger"),
    rows<Usage>("usage"),
    rows<EventRow>("event"),
  ]);
  const ledger = familyTest
    ? orders.filter(
        (o) =>
          o.tier === "family" &&
          o.amount === orderTerms({ tier: "family" }).dollars * 100 &&
          (o.currency ?? "usd") === "usd" &&
          (o.catalog ?? "original") === "original",
      )
    : orders;
  const summary = summarize(ledger, usage, events, spend, billed);
  const compatibility = familyTest
    ? {
        experiment: "US Family",
        spend,
        grossReceipts: summary.revenueByCurrency.USD?.gross ?? 0,
        knownCosts: summary.knownCostsUSD,
        actualCosts: summary.actualCostsUSD,
        previewCostPerPaidBuyer: summary.previewCostPerPaidBuyerUSD,
        costPerPurchase: summary.costPerPurchaseUSD,
        afterAdvertising: summary.afterAdvertisingUSD,
        decision:
          scope === "paid" &&
          summary.deliveredOrders >= 2 &&
          summary.afterAdvertisingUSD !== null &&
          summary.afterAdvertisingUSD > 0
            ? "Review seven-day results before releasing funds"
            : "Hold remaining budget",
      }
    : {};
  console.log(
    JSON.stringify(
      {
        scope,
        campaign: campaign ?? "all",
        from: new Date(start).toISOString(),
        coverage:
          "Consenting browser journeys only. Operations and receipts are separate. Null means unknown. No FX rates or tax assumptions applied.",
        ...summary,
        ...compatibility,
      },
      null,
      2,
    ),
  );
}
void report();
