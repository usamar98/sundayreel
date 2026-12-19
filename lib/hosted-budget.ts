import { change, day, digest, ensure, get } from "./db";
import { renderCapCents } from "./hosted-policy";
import type { Job } from "./model";

// Integer microdollars. Medium 2x at $0.00017/s, $0.000025/invocation.
// A reservation covers the 1,050s task ceiling plus startup/cleanup margin.
// Failed or lost tasks with no completion report retain their full charge.
const maximum = 190_000;
const period = 31 * day;
const ledger = "hosted-render-v1";
type Kind = Job["kind"];
type Hold = { kind: Kind; until: number };
type Run = { kind: Kind; at: number };
type Usage = Record<Kind, number>;
type Budget = {
  holds: Record<string, Hold>;
  running: Record<string, Run>;
  days: Record<string, Usage>;
};

export const capacityError =
  "Rendering capacity is full. Your draft is saved. Keep editing and try again later.";

const keyFor = (pid: string, kind: Kind, hash: string) =>
  digest([pid, kind, hash].join(":"));

function record(b: Budget, kind: Kind, at: number, cost: number) {
  const date = Math.floor(at / day);
  const bucket = (b.days[date] ??= { opening: 0, proof: 0, final: 0 });
  bucket[kind] += cost;
}

function prune(previous: Budget | undefined, now: number): Budget {
  const b = previous ?? { holds: {}, running: {}, days: {} };
  for (const [id, hold] of Object.entries(b.holds))
    if (hold.until <= now) delete b.holds[id];
  for (const [id, run] of Object.entries(b.running)) {
    if (run.at + 60 * 60_000 > now) continue;
    record(b, run.kind, run.at + 60 * 60_000, maximum);
    delete b.running[id];
  }
  // Retain the entire oldest UTC day, including across billing boundaries.
  for (const date of Object.keys(b.days))
    if ((Number(date) + 1) * day <= now - period) delete b.days[date];
  return b;
}

function fits(b: Budget, id: string, kind: Kind) {
  if (b.holds[id]) return true;
  const cap = renderCapCents() * 10_000;
  const used = { opening: 0, proof: 0, final: 0 };
  for (const entry of Object.values(b.days)) {
    used.opening += entry.opening;
    used.proof += entry.proof;
    used.final += entry.final;
  }
  for (const entry of [...Object.values(b.holds), ...Object.values(b.running)])
    used[entry.kind] += maximum;
  used[kind] += maximum;
  // Keep room for storyboard proofs and protect the last 30% for delivery.
  const previews = used.opening + used.proof;
  return (
    previews + used.final <= cap &&
    (kind === "final" || previews <= cap * 0.7) &&
    (kind !== "opening" || used.opening <= cap * 0.45)
  );
}

// A read-only check avoids waking the cloud machine repeatedly for a retry
// that cannot run. The claim below always rechecks in an atomic write.
export async function availableRenders() {
  const b = prune(await get<Budget>("system", ledger), Date.now());
  return (pid: string, j: Pick<Job, "kind" | "hash" | "director">) => {
    const kind = j.director ? "final" : j.kind;
    return fits(b, keyFor(pid, kind, j.hash), kind);
  };
}

// Reserve before queueing a preview or opening Stripe Checkout. Simultaneous
// clicks on the same cut share a reservation. A worker consumes it once.
export async function holdRender(pid: string, kind: Kind, hash: string, replaceFinal?: string) {
  const id = keyFor(pid, kind, hash);
  const now = Date.now();
  await change<Budget, void>("system", ledger, (prev) => {
    const b = prune(prev, now);
    // An optional post-payment edit replaces the first export, not a revision.
    // Transfer that checkout's hold in the same atomic budget write.
    if (kind === "final" && replaceFinal && replaceFinal !== hash)
      delete b.holds[keyFor(pid, kind, replaceFinal)];
    ensure(fits(b, id, kind), capacityError, 429);
    b.holds[id] ??= {
      kind,
      until: now + (kind === "final" ? 26 : 1) * 60 * 60_000,
    };
    return [b, undefined];
  });
}

export async function releaseRender(pid: string, kind: Kind, hash: string) {
  const id = keyFor(pid, kind, hash);
  await change<Budget, void>("system", ledger, (b) => {
    if (b) delete b.holds[id];
    return [b, undefined];
  });
}

export async function startRender(pid: string, job: Job, key: string) {
  const kind = job.director ? "final" : job.kind;
  const id = keyFor(pid, kind, job.hash);
  const attempt = digest(key);
  const now = Date.now();
  await change<Budget, void>("system", ledger, (prev) => {
    const b = prune(prev, now);
    ensure(!b.running[attempt] && fits(b, id, kind), capacityError, 429);
    delete b.holds[id];
    b.running[attempt] = { kind, at: now };
    return [b, undefined];
  });
}

export async function settleRender(key: string) {
  const attempt = digest(key);
  const now = Date.now();
  await change<Budget, void>("system", ledger, (prev) => {
    const b = prune(prev, now);
    const run = b.running[attempt];
    if (run) {
      // The server observes encoding and transfers, not the entire provider
      // lifecycle. Include 20 extra seconds and never refund a missing run.
      const seconds = Math.max(0, Math.ceil((now - run.at) / 1000)) + 20;
      record(b, run.kind, now, Math.min(maximum, 25 + seconds * 170));
      delete b.running[attempt];
    }
    return [b, undefined];
  });
}
