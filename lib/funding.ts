import { digest, ensure, local } from "./db";
import type { Fund, Project, Session } from "./model";
import { quote } from "./catalog";

type Ledger = Pick<Project, "funds">;
export const fundingEnabled = () =>
  local && process.env.ENABLE_GROUP_GIFTING === "1";
const livePending = (f: Fund) =>
  f.state === "pending" && f.at + 900000 > Date.now();
const active = (f: Fund) => f.state === "cleared" || livePending(f);
export const funded = (p: Ledger) =>
  (p.funds || [])
    .filter((f) => f.state === "cleared")
    .reduce((n, f) => n + f.amount, 0);
export const hasFunding = (p: Ledger) => !!p.funds?.some(active);
export const pendingFunding = (p: Ledger) => !!p.funds?.some(livePending);
function actorID(s: Session) {
  ensure(s.scope === "invite" && !!s.actor);
  return digest(s.pid + "-pledge-" + s.actor);
}

export function fundingView(p: Project, s: Session) {
  const { currency, amount } = quote(p.draft);
  const activeFunds = (p.funds || []).filter(active);
  const available = Math.max(
    0,
    amount - 100 - activeFunds.reduce((n, f) => n + f.amount, 0),
  );
  const f = p.funds?.find((f) => f.id === actorID(s));
  return {
    currency,
    available,
    closed: p.orders.some((o) => o.status === "pending" || o.status === "paid"),
    mine: f
      ? {
          amount: f.amount,
          state:
            f.state === "pending" && !livePending(f) ? "cancelled" : f.state,
        }
      : undefined,
  };
}

// Called inside the same optimistic project write as all order mutations.
// A test checkout always leaves at least one currency unit for the organizer.
export function changeFunding(
  p: Project,
  s: Session,
  choice: unknown,
  amount: unknown,
  id?: string,
) {
  ensure(fundingEnabled());
  ensure(
    !p.orders.some((o) => o.status === "pending" || o.status === "paid"),
    "Payment is already in progress.",
    409,
  );
  const owner = s.scope === "owner";
  const key = owner ? id : actorID(s);
  const funds = (p.funds ??= []);
  const existing = funds.find((f) => f.id === key);
  if (!owner && choice === "reserve") {
    if (existing) {
      ensure(
        existing.amount === amount,
        "You already made a contribution.",
        409,
      );
      return;
    }
    const { currency, available } = fundingView(p, s);
    ensure(
      typeof amount === "number" &&
        Number.isSafeInteger(amount) &&
        amount >= 100 &&
        amount <= available &&
        funds.length < 60,
      "Check your contribution and remaining balance.",
      422,
    );
    funds.push({
      id: key!,
      amount,
      currency,
      state: "pending",
      at: Date.now(),
    });
    return;
  }
  ensure(existing, "Contribution not found.", 404);
  if (!owner && choice === "confirm") {
    if (existing.state === "cleared") return;
    ensure(livePending(existing), "The reservation expired.", 409);
    existing.state = "cleared";
  } else if (choice === "cancel") {
    ensure(
      existing.state === "pending" || existing.state === "cancelled",
      "Cancel a pending contribution or refund a confirmed one.",
      409,
    );
    existing.state = "cancelled";
  } else if (choice === "refund") {
    ensure(
      existing.state === "cleared" || existing.state === "refunded",
      "Only confirmed contributions can be refunded.",
      409,
    );
    existing.state = "refunded";
  } else ensure(false);
}

export function applyFunding(p: Project, price: number, currency: string) {
  if (!hasFunding(p)) return price;
  ensure(
    fundingEnabled(),
    "Test contributions cannot be used in a live order.",
    409,
  );
  ensure(
    !p.funds?.some((f) => active(f) && f.currency !== currency) &&
      price - funded(p) >= 100,
    "Check your contribution and remaining balance.",
    409,
  );
  for (const f of p.funds || [])
    if (f.state === "pending") f.state = "cancelled";
  return price - funded(p);
}

export function refundFunding(p: Ledger) {
  for (const f of p.funds || []) {
    if (f.state === "pending") f.state = "cancelled";
    if (f.state === "cleared") f.state = "refunded";
  }
}
