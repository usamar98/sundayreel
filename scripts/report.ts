import { list } from "../lib/db";
import type { EventRow, Usage } from "../lib/model";
import { campaigns, main, analyticsEvents } from "../lib/catalog";
type Ledger = {
  amount: number;
  status: string;
  delivered?: number;
  scope: string;
  campaign: string;
  tier: string;
  at: number;
};
async function report() {
  const arg = process.argv.find((a) => a.startsWith("--spend="))?.split("=")[1];
  const spend = arg ? Number(arg) : null;
  if (spend !== null && (!Number.isFinite(spend) || spend < 0))
    throw Error("Supply a nonnegative ad spend in USD.");
  const start = Date.parse(process.env.EXPERIMENT_START || "1970-01-01");
  const match = <T extends { scope: string; campaign: string; at: number }>({
    data,
  }: {
    data: T;
  }) =>
    data.scope === "paid" &&
    campaigns.includes(data.campaign) &&
    data.at >= start;
  const ledger = (await list<Ledger>("ledger"))
    .filter(match)
    .map((r) => r.data)
    .filter((v) => v.tier === "family" && v.amount === main.dollars * 100);
  const usage = (await list<Usage>("usage")).filter(match).map((r) => r.data);
  const events = (await list<EventRow>("event"))
    .filter(match)
    .map((r) => r.data);
  const receipts = ledger.reduce((a, b) => a + b.amount / 100, 0),
    refunds = ledger.filter((v) => v.status === "refunded"),
    delivered = ledger.filter((v) => v.status === "paid" && v.delivered);
  const unknown = Array.from(
    new Set(usage.filter((u) => u.cost === null).map((u) => u.kind)),
  );
  const known = usage.reduce((sum, u) => sum + (u.cost || 0), 0);
  const preview = usage.filter((u) => u.kind === "opening");
  const total =
    spend !== null && !unknown.length && (!ledger.length || usage.length)
      ? receipts - refunds.length * main.dollars - spend - known
      : null;
  const divide = (amount: number | null) =>
    amount === null || !ledger.length ? null : amount / ledger.length;
  console.log(
    JSON.stringify(
      {
        scope:
          "Consented US experiment, live Family sales only. Null means unknown.",
        spend,
        grossReceipts: receipts,
        paidOrders: ledger.length,
        deliveredOrders: delivered.length,
        refunds: refunds.length,
        knownCosts: known,
        unknownCosts: unknown,
        actualCosts: unknown.length ? null : known,
        previewCostPerPaidBuyer: divide(
          preview.some((u) => u.cost === null) || !preview.length
            ? null
            : preview.reduce((n, u) => n + u.cost!, 0),
        ),
        costPerPurchase: divide(spend),
        afterAdvertising: total,
        decision:
          delivered.length >= 2 && total !== null && total > 0
            ? "Review seven-day results before releasing funds"
            : "Hold remaining budget",
        events: Object.fromEntries(
          analyticsEvents.map((name) => [
            name,
            events.filter((v) => v.event === name).length,
          ]),
        ),
      },
      null,
      2,
    ),
  );
}
void report();
