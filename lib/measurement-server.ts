import { digest } from "./db";
import {
  campaigns,
  attribution,
  consentAllowed,
  safeVisitor,
} from "./measurement";
import { germanPaths, englishPath, privatePaths } from "./locales";
import type { Project, Order } from "./model";

export function publicPath(raw: unknown) {
  if (typeof raw !== "string") return;
  const en = englishPath(raw);
  if (!privatePaths.includes(en) && Object.hasOwn(germanPaths, en)) return raw;
}
export function readConsent(headers: Headers, b: Record<string, unknown>) {
  const visitor = safeVisitor(b.visitor);
  const consent = consentAllowed(headers, b.consent);
  const utm = attribution(b.attribution);
  const campaign =
    typeof b.campaign === "string" && campaigns.includes(b.campaign)
      ? b.campaign
      : utm.content || utm.campaign || "";
  return {
    consent,
    campaign: consent ? campaign : "",
    journey: consent && visitor ? digest("visitor:" + visitor) : undefined,
    attribution: consent ? utm : undefined,
  };
}
export function saveConsent(
  p: Project,
  choice: ReturnType<typeof readConsent>,
) {
  if (p.adminTest) return;
  if (!choice.consent) {
    for (const o of p.orders) o.measured = false;
    p.journey = undefined;
    p.attribution = undefined;
    p.campaign = "";
  } else {
    p.journey ??= choice.journey;
    p.attribution ??= choice.attribution;
    p.campaign ||= choice.campaign;
  }
  p.consent = choice.consent;
}

// The order event nonce is independent from the Stripe ID, private link and project ID.
export function conversion(
  order: Pick<Order, "event" | "amount" | "currency">,
) {
  return {
    name: "Purchase" as const,
    id: digest("purchase:" + order.event),
    currency: (order.currency ?? "usd").toUpperCase(),
    value: order.amount / 100,
  };
}
export function eligible(p: Project, o: Order) {
  return !!(
    p.consent &&
    !p.adminTest &&
    !p.demo &&
    p.journey &&
    o.measured &&
    o.paid &&
    o.status === "paid" &&
    o.paid > Date.now() - 86400000
  );
}
export function claimConversions(p: Project, journey?: string) {
  if (!journey || p.journey !== journey) return [];
  return p.orders.flatMap((o) => {
    if (o.pixelClaimed || !eligible(p, o)) return [];
    o.pixelClaimed = Date.now();
    return [conversion(o)];
  });
}
