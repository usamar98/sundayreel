import { change, ensure, token } from "./db";
import { activeTerms } from "./catalog";
import type { Project, Job } from "./model";
import { event, update, usage } from "./projects";
import { empty } from "./timeline";

export const due = (j: Job) =>
  j.status === "queued" || (j.status === "running" && j.lease < Date.now());

const rank = { final: 0, proof: 1, opening: 2 };
export const priority = (a: Job, b: Job) =>
  rank[a.director ? "final" : a.kind] - rank[b.director ? "final" : b.kind] || a.created - b.created;

export function nextJob(p: Project, director = false) {
  return p.jobs.filter(j => (director || !j.director) && due(j)).sort(priority)[0];
}

const leaseMs = 240_000;
export async function claimNext(
  pid: string,
  allowed: (p: Project) => boolean = () => true,
  director = false,
) {
  const key = token();
  return update(pid, (p) => {
    if (!allowed(p)) return;
    const j = nextJob(p, director);
    if (!j) return;
    if (j.attempts >= 3 || j.director?.started) {
      j.status = "failed";
      return;
    }
    j.attemptId = key;
    j.lease = Date.now() + leaseMs;
    j.attempts++;
    j.done = 0;
    j.status = "running";
    return { j, p, key };
  });
}

export function current(p: Project, key: string) {
  const job = p.jobs.find((job) => job.attemptId === key);
  ensure(
    job?.status === "running" && job.lease > Date.now(),
    "Render lease ended.",
    409,
  );
  return job;
}

// The encoder has no use for unselected source memories, book pages, timeline
// details, email, original photos, payments, sharing tokens or the project id.
export function cutFor(p: Project, j: Job) {
  const d = j.snapshot;
  const terms = activeTerms(p);
  const scenes = d.scenes.map((s, index) => {
    for (const id of [s.photo, s.pair, s.voice, s.clip]) {
      if (id) ensure(p.assets.some((a) => a.id === id && !a.guest));
    }
    const {
      photo,
      pair,
      voice,
      clip,
      muted,
      trim,
      audioLength,
      line,
      hold,
      zoom,
      x,
      y,
      rotation,
      color,
      chapter,
    } = s;
    return {
      id: String(index),
      source: "",
      date: "",
      locked: false,
      approved: true,
      photo,
      pair,
      voice,
      clip,
      muted,
      trim,
      audioLength,
      line,
      hold,
      zoom,
      x,
      y,
      rotation,
      color,
      chapter,
    };
  });
  return {
    draft: {
      ...empty(),
      name: d.name,
      music: d.music,
      captions: d.captions,
      tone: d.tone,
      language: d.language,
      scenes,
    },
    height: j.kind === "final" || j.director ? terms.height : 360,
    vertical: (j.kind === "final" || !!j.director) && !!terms.vertical,
    directorSeconds: j.director?.seconds,
  };
}

export async function advance(pid: string, key: string, done: number) {
  await update(pid, (p) => {
    const job = current(p, key);
    ensure(Number.isInteger(done) && done >= 0 && done <= job.total);
    job.done = Math.max(job.done, done);
    job.lease = Date.now() + leaseMs;
  });
}

export type Output = { output: string; vtt: string; vertical?: string };
export async function finish(
  pid: string,
  key: string,
  result: Output,
  bytes: number,
) {
  const { p, order, j } = await update(pid, (p) => {
    const j = current(p, key);
    ensure(j.done === j.total && (!result.vertical || j.kind === "final" || j.director));
    Object.assign(j, result);
    j.status = "ready";
    const order = p.orders.find((o) => o.id === j.order);
    if (order && !order.delivered) order.delivered = Date.now();
    return { p, order, j };
  });
  // A failed measurement write must never remove a committed download.
  if (j.kind === "opening")
    await event(p, "preview_ready", { ms: Date.now() - j.created }, j.id);
  await measureDelivery(p, order);
  await usage(p, "storage", bytes, "bytes").catch(() => {});
}
export async function measureDelivery(p: Project, order?: Project["orders"][number]) {
  if (order && !p.adminTest && order.status === "paid") {
    await change<Record<string, unknown>, void>("ledger", order.id, (row) => [
      { ...row, delivered: order.delivered },
      undefined,
    ]).catch(() => {});
    await event(p, "delivery", {}, order.event + "-delivered");
  }
}

export async function failRender(pid: string, key: string) {
  const { p, j } = await update(pid, (p) => {
    const j = current(p, key);
    j.status = !j.director && j.attempts < 3 ? "queued" : "failed";
    return { p, j };
  });
  if (j.status === "failed") {
    await event(p, "technical_failure", {}, j.id);
    await usage(p, "render_failure", 1, "failed attempts", 0, j.attempts - 1);
  }
}

export function recordTime(p: Project, j: Job, started: number) {
  const rate = process.env.RENDER_USD_PER_SECOND
    ? Number(process.env.RENDER_USD_PER_SECOND)
    : null;
  return usage(
    p,
    j.kind,
    (Date.now() - started) / 1000,
    "worker seconds",
    rate,
    j.attempts - 1,
  );
}
