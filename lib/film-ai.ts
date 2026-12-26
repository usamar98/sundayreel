import type { Project } from "./model";
import { providersAllowed, testMailbox } from "./admin-test";
import { local } from "./db";
import { production } from "./domain";
import { directorDurations, offers, orderTerms } from "./pricing";

// The paid media switch is independent of the hosted FFmpeg allowance.
// Existing keys and legacy AI flags alone must never turn it on.
export function paidFal(env = process.env) {
  const cap = Number(env.DAILY_CAP_CENTS);
  return env.REEL_MODE === "cloud" && production(env) &&
    env.ENABLE_PAID_FAL === "1" && !!env.FAL_KEY?.trim() &&
    Number.isSafeInteger(cap) && cap > 0;
}

export function paidCustomer(p: Project) {
  // Session and intent are written by checkout and the signed Stripe webhook,
  // never by a browser, redirect URL or local/test payment.
  return !p.adminTest && !p.demo && !!p.email && !!p.rights && p.kept &&
    p.orders.some(o => o.status === "paid" && o.amount > 0 && !!o.paid &&
      o.session?.startsWith("cs_live_") && o.intent?.startsWith("pi_"));
}

export function filmAccess(p: Project) {
  if (local) return providersAllowed(p); // real fal adapters are disabled locally
  const order = p.orders.find(o => o.status === "paid" || o.status === "test");
  if (order && p.jobs.filter(j => j.order === order.id).length > orderTerms(order).revisions)
    return false;
  if (!p.adminTest) return paidCustomer(p);
  return !!p.user && !!p.email && p.email === testMailbox() &&
    p.kept && !p.demo && !!p.rights && providersAllowed(p);
}

export const motionModels = {
  minimax: { path: "minimax/h3-max-turbo/image-to-video", rate: 0.04, cents: 25 },
  muse: { path: "meta/muse-video-2/image-to-video", rate: 0.08, cents: 40 },
  // Only for jobs already submitted before the upgrade.
  longcat: { path: "fal-ai/longcat-video/image-to-video/720p", rate: 0.04, cents: 22 },
} as const;
export type MotionModel = keyof typeof motionModels;
export const narrationRate = 0.0001;

export function motionOptions(env = process.env) {
  const models = ["minimax", "muse"] as const;
  return models.filter(model =>
    paidFal(env) && env.ENABLE_PHOTO_MOTION === "1" &&
    Number(env.DAILY_CAP_CENTS) >= motionModels[model].cents);
}
export function narrationEnabled(env = process.env) {
  return paidFal(env) && env.NARRATOR_LICENSED === "1" &&
    Number(env.DAILY_CAP_CENTS) >= 2;
}
export { directorModel } from "./director-plan";
export const directorCents = (seconds: number) => (seconds + 20) * 5;
export function directorEnabled(seconds = offers.short.to, env = process.env) {
  return paidFal(env) && env.ENABLE_FAL_DIRECTOR === "1" &&
    env.DISABLE_HOSTED_RENDERER !== "1" && env.TRIGGER_FREE_MODE !== "0" &&
    directorDurations.has(seconds) && Number(env.DAILY_CAP_CENTS) >= directorCents(seconds);
}
export function directorAccess(p: Project) {
  return !!(filmAccess(p) && !p.demo && p.kept && p.email && p.rights &&
    (p.adminTest || p.orders.some(o => o.status === "paid" && o.finishWithAI)) &&
    !p.jobs.some(j => j.kind === "final" && j.status !== "cancelled"));
}
export const filmToolsConfigured = () =>
  directorEnabled() || narrationEnabled() || motionOptions().length > 0;
