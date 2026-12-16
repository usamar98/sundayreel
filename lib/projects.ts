import { limits, offers, analyticsEvents } from "./catalog";
import {
  change,
  get,
  set,
  day,
  token,
  digest,
  ensure,
  local,
  cloud,
} from "./db";
import type {
  Project,
  Grant,
  Session,
  Studio,
  Job,
  Order,
  Usage,
  EventRow,
} from "./model";
import { empty, type Draft, uid } from "./timeline";
import { remove } from "./store";
import { localNarrator } from "./narrator";
export const ai =
  cloud && process.env.ENABLE_AI === "1" && !!process.env.OPENAI_API_KEY;
export const live =
  cloud &&
  process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") &&
  process.env.ENABLE_LIVE === "1";
export const scope = (p: Pick<Project, "demo">) =>
  p.demo ? "demo" : live ? "paid" : "test";
export const version = (d: Draft, opening = false) =>
  digest(
    JSON.stringify({
      renderVersion: 2,
      tone: d.tone,
      name: d.name,
      tier: d.tier,
      music: d.music,
      captions: d.captions,
      scenes: d.scenes
        .slice(0, opening ? 1 : undefined)
        .map((s) => [
          s.id,
          s.chapter,
          s.photo,
          s.pair,
          s.voice,
          s.muted,
          s.trim,
          s.audioLength,
          s.line,
          s.hold,
          s.zoom,
          s.x,
          s.y,
          s.rotation,
          s.color,
        ]),
    }),
  );
export function project(): Project {
  return {
    id: uid(),
    created: Date.now(),
    expires: Date.now() + day * limits.guestDays,
    epoch: 0,
    revision: 0,
    assets: [],
    draft: empty(),
    history: [],
    kept: false,
    grants: [],
    queue: [],
    jobs: [],
    orders: [],
    tickets: [],
    consent: false,
    campaign: "",
    demo: false,
    aiCount: 0,
  };
}
export function authorized(
  p: Project | undefined,
  s: Session,
): asserts p is Project {
  ensure(
    p &&
      p.id === s.pid &&
      s.until > Date.now() &&
      p.expires > Date.now() &&
      s.epoch === p.epoch,
  );
  if (s.scope !== "owner") {
    const g = p.grants.find((g) => g.hash === s.grant && g.kind === s.scope);
    ensure(g && g.release <= Date.now() && g.expires > Date.now());
  }
}
export function studio(p: Project): Studio {
  const {
    id,
    created,
    expires,
    email,
    revision,
    assets,
    draft,
    kept,
    queue,
    demo,
    rights,
  } = p;
  return {
    id,
    created,
    expires,
    email,
    revision,
    assets: assets.map((a) => ({ ...a, original: undefined })),
    draft,
    kept,
    queue,
    demo,
    rights,
    canUndo: p.history.length > 0,
    local,
    ai,
    narrator:
      localNarrator ||
      (ai &&
        process.env.NARRATOR_LICENSED === "1" &&
        !!process.env.ELEVENLABS_STOCK_VOICE &&
        !!process.env.ELEVENLABS_KEY),
    hash: version(draft),
    openingHash: version(draft, true),
    orders: p.orders.map((o) => ({
      ...o,
      event: undefined,
      session: undefined,
      intent: undefined,
      approval: undefined,
    })),
    jobs: p.jobs.map((j) => ({
      ...j,
      burn: j.snapshot.captions === "burn",
      snapshot: undefined,
      attemptId: undefined,
    })),
    grants: p.grants.map((g) => ({ ...g, pin: undefined, hash: undefined })),
  };
}
export async function update<R>(
  id: string,
  apply: (p: Project) => R,
  s?: Session,
) {
  return change<Project, R>("project", id, (p) => {
    ensure(p && p.expires > Date.now());
    if (s) authorized(p, s);
    const r = apply(p);
    return [p, r];
  });
}
export async function event(
  p: Pick<Project, "consent" | "campaign" | "demo">,
  name: string,
  extra: Partial<EventRow> = {},
  id = uid(),
) {
  if (!p.consent || !analyticsEvents.includes(name)) return;
  await set("event", id, {
    event: name,
    at: Date.now(),
    scope: scope(p),
    campaign: p.campaign,
    ...extra,
  });
}
export async function usage(
  p: Project,
  kind: string,
  quantity: number,
  unit: string,
  price: number | null = null,
  retry = 0,
) {
  const u: Usage = {
    kind,
    quantity,
    unit,
    price,
    cost: price === null ? null : price * quantity,
    retry,
    scope: scope(p),
    campaign: p.consent ? p.campaign : "",
    at: Date.now(),
  };
  await set("usage", uid(), u);
}
export function schedule(
  p: Project,
  kind: Job["kind"],
  draft = p.draft,
  order?: string,
) {
  const hash = version(draft, kind === "opening");
  const existing = p.jobs.find(
    (j) =>
      j.hash === hash &&
      j.kind === kind &&
      j.order === order &&
      j.status !== "cancelled",
  );
  if (existing) return existing;
  if (kind !== "final")
    ensure(
      p.jobs.filter((j) => j.kind !== "final").length < limits.freeRenders,
      "Preview limit reached. Keep editing with browser playback.",
      429,
    );
  const snap = structuredClone(draft);
  if (kind === "opening") snap.scenes = snap.scenes.slice(0, 1);
  const job: Job = {
    id: uid(),
    status: "queued",
    kind,
    hash,
    order,
    attempts: 0,
    lease: 0,
    done: 0,
    created: Date.now(),
    total: snap.scenes.length,
    snapshot: snap,
  };
  p.jobs.push(job);
  return job;
}
export function paid(p: Project) {
  return p.orders.find((o) => o.status === "paid");
}
export function settle(
  p: Project,
  id: string,
  status: Order["status"],
  amount: number,
  currency: string,
  intent?: string,
) {
  const o = p.orders.find((o) => o.id === id);
  ensure(
    o && amount === o.amount && currency === "usd",
    "Order mismatch.",
    400,
  );
  if (
    o.status === "refunded" ||
    o.status === status ||
    (o.status === "paid" && status !== "refunded")
  )
    return false;
  o.status = status;
  if (status === "paid") {
    o.paid = Date.now();
    o.intent = intent;
    p.expires = Date.now() + day * o.approval.days;
    schedule(p, "final", o.approval, id);
  }
  if (status === "refunded") {
    p.grants = p.grants.filter((g) => g.kind !== "gift");
    for (const j of p.jobs) if (j.order === id) j.status = "cancelled";
  }
  return true;
}
export async function transition(
  pid: string,
  id: string,
  status: Order["status"],
  amount: number,
  currency: string,
  intent?: string,
) {
  const { changed, p, o } = await update(pid, (p) => ({
    changed: settle(p, id, status, amount, currency, intent),
    o: p.orders.find((o) => o.id === id)!,
    p,
  }));
  if (!changed) return;
  if (intent) await set("intent", digest(intent), { pid, id });
  if (status === "paid" || status === "refunded") {
    await set("ledger", id, {
      status,
      amount,
      currency,
      at: o.paid,
      scope: scope(p),
      campaign: p.consent ? p.campaign : "",
      tier: o.tier,
      delivered: o.delivered,
    });
    await event(
      p,
      status === "paid" ? "payment" : "refund",
      { value: amount / 100 },
      status + o.event,
    );
    if (status === "paid")
      await usage(p, "payment_fee", 1, "sale", local ? 0 : null);
  }
}
export function grantFor(p: Project, s: Session): Grant {
  const grant = p.grants.find((g) => g.hash === s.grant);
  ensure(grant);
  return grant;
}
export function allowedFile(
  p: Project,
  s: Session,
  id: string,
  download: boolean,
) {
  authorized(p, s);
  ensure(s.scope !== "invite");
  if (s.scope === "owner") {
    const a = p.assets.find((a) => a.id === id);
    if (a) return a.format;
  }
  const job = p.jobs.find(
    (j) => j.status === "ready" && [j.output, j.vertical, j.vtt].includes(id),
  );
  ensure(job);
  if (s.scope === "gift") {
    const g = grantFor(p, s);
    ensure(
      job.kind === "final" && job.id === g.job && (!download || g.download),
    );
  }
  if (job.kind === "final") ensure(paid(p)?.id === job.order);
  return job.vtt === id ? "text/vtt" : "video/mp4";
}
export function newOrder(p: Project): Order {
  const hash = version(p.draft);
  const pending = p.orders.find(
    (o) => o.hash === hash && o.status === "pending",
  );
  if (pending) return pending;
  ensure(
    !p.orders.some((o) => ["pending", "paid"].includes(o.status)),
    "Complete or cancel your existing checkout first.",
    409,
  );
  const o: Order = {
    id: uid(),
    hash,
    status: "pending",
    amount: offers[p.draft.tier].dollars * 100,
    tier: p.draft.tier,
    created: Date.now(),
    approval: structuredClone(p.draft),
    event: token(),
  };
  p.orders.push(o);
  return o;
}
export function keys(p: Project) {
  return [
    ...p.assets.flatMap((a) => [a.id, a.original]),
    ...p.jobs.flatMap((j) => [j.output, j.vertical, j.vtt]),
    ...p.tickets.flatMap((t) => [t.id, t.asset]),
  ].filter((v): v is string => !!v);
}
export async function purge(pid: string, s?: Session) {
  // Persist a deletion intent before invalidation, then reconcile with the last committed snapshot.
  const p = await get<Project>("project", pid);
  if (!p) return;
  if (s) {
    authorized(p, s);
    ensure(s.scope === "owner");
    ensure(
      !p.orders.some((o) => o.status === "pending"),
      "Cancel or complete pending checkout first.",
      409,
    );
  }
  await set("deletion", pid, { at: Date.now(), pending: true, keys: keys(p) });
  const old = await change<Project, Project | undefined>(
    "project",
    pid,
    (v) => {
      if (s) authorized(v, s);
      return [undefined, v];
    },
  );
  if (p.email)
    await change<{ pid: string }, void>("account", digest(p.email), (v) => [
      v?.pid === pid ? undefined : v,
      undefined,
    ]);
  const objects = keys(old || p);
  if (cloud)
    for (const t of p.tickets)
      await set("reap", t.id, { at: t.expires + 60000 });
  await set("deletion", pid, { at: Date.now(), pending: true, keys: objects });
  await remove(objects);
  await set("deletion", pid, { at: Date.now(), pending: false });
}
