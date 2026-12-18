import { production } from "./domain";

// Only a production cloud installation can accept work on the pinned project.
// Explicit opt-outs, including the emergency stop, always take precedence.
export function customerRendering(env = process.env) {
  return (env.TRIGGER_ENABLE_CUSTOMERS ?? "1") === "1";
}

export function freeWorkerMode(env = process.env) {
  return (
    env.REEL_MODE === "cloud" &&
    production(env) &&
    env.TRIGGER_FREE_MODE !== "0"
  );
}

export function renderCapCents(env = process.env) {
  const cap = Number(env.TRIGGER_RENDER_CAP_CENTS ?? 300);
  return Number.isSafeInteger(cap) && cap > 0 ? Math.min(cap, 300) : 0;
}
