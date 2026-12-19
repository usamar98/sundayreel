import { bookPhotos, bookSchema, projectBook } from "./book";
import { providersAllowed, requireTestOwner, testAccount } from "./admin-test";
import {
  activeTerms,
  fulfilled,
  editionLocked,
  catalogVersion,
  limits,
  offers,
  quote,
  analyticsEvents,
} from "./catalog";
import {
  applyFunding,
  funded,
  fundingEnabled,
  hasFunding,
  refundFunding,
} from "./funding";
import { falEnabled } from "./fal";
import { directorAccess, directorEnabled, filmAccess, filmToolsConfigured, motionOptions, narrationEnabled } from "./film-ai";
import { colorizationEnabled } from "./restore-policy";
import { attribution, campaigns, type EventKey } from "./measurement";
import { publicPath } from "./measurement-server";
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
import { canRead, voiceOf, withReadings, type Reading } from "./voiceover";
export const ai = falEnabled();
export const cloudNarrator = narrationEnabled();

// A take belongs only to this project's assets. The user's choice and exact
// words identify the take, so reordering photos never bills for another read.
export function readingKey(d: Draft, line: string) {
  return digest(JSON.stringify([d.language ?? "en", voiceOf(d), line]));
}
export function readingsFor(p: Project, draft = p.draft): Reading[] {
  if (!voiceOf(draft)) return [];
  return draft.scenes.flatMap((scene) => {
    if (!canRead(scene, p.assets)) return [];
    const key = readingKey(draft, scene.line);
    const asset = p.assets.find(
      (a) => a.kind === "narrator" && !a.guest && a.readingKey === key,
    );
    return asset
      ? [{ scene: scene.id, id: asset.id, seconds: asset.seconds }]
      : [];
  });
}
export const live =
  cloud &&
  process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") &&
  process.env.ENABLE_LIVE === "1";
export const scope = (p: Pick<Project, "demo" | "adminTest">) =>
  p.adminTest ? "test" : p.demo ? "demo" : live ? "paid" : "test";
export const version = (d: Draft, opening = false) =>
  digest(
    JSON.stringify({
      renderVersion: 2,
      // JSONB reorders object keys. Use the original draft schema order so
      // saving and reloading a book cannot invalidate a reviewed proof.
      book: opening || !d.book ? undefined : bookSchema.parse(d.book),
      language: d.language,
      narration: voiceOf(d),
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
          ...(s.clip ? [s.clip] : []),
          ...(!opening && (s.date || s.milestone || s.place)
            ? [{ date: s.date, title: s.milestone, place: s.place }]
            : []),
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
  if (s.scope === "owner" && (p.adminTest || s.verifiedAdmin))
    requireTestOwner(p, s);
  if (s.scope !== "owner") {
    const g = p.grants.find((g) => g.hash === s.grant && g.kind === s.scope);
    ensure(g && g.release <= Date.now() && g.expires > Date.now());
  }
}
export function studio(p: Project): Studio {
  const providers = providersAllowed(p);
  const access = filmAccess(p);
  const director = directorEnabled(activeTerms(p).from);
  const models = access && !p.demo ? motionOptions() : [];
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
    assets: assets
      .filter((a) => !a.guest || submitted(p, a.id))
      .map((a) => ({
        ...a,
        original: undefined,
        actor: undefined,
        readingKey: undefined,
      })),
    draft,
    kept,
    queue: queue.map((c) => ({ ...c, submission: undefined })),
    demo,
    rights,
    funds: p.funds?.map((f) =>
      f.state === "pending" && f.at + 900000 <= Date.now()
        ? { ...f, state: "cancelled" }
        : f,
    ),
    funded: funded(p),
    hasFunding: hasFunding(p),
    fundingEnabled: fundingEnabled(),
    ...(p.adminTest
      ? { adminTest: true, adminAI: !!p.adminAI, adminAIAvailable: ai || filmToolsConfigured() }
      : {}),
    colorization: providers && colorizationEnabled(),
    offerFilmAI: !!live && !p.adminTest && !demo && filmToolsConfigured(),
    offerDirector: !!live && !p.adminTest && !demo && director,
    director: director && directorAccess(p),
    filmVoice: access && cloudNarrator,
    motionEnabled: models.length > 0,
    motionModels: models,
    motions: (p.motions ?? []).map(({ id, scene, photo, status, asset, model }) => ({
      model,
      id,
      scene,
      photo,
      status,
      asset,
    })),
    canUndo: p.history.length > 0,
    local,
    ai: providers && ai,
    narrator: localNarrator || (access && cloudNarrator),
    readings: readingsFor(p),
    hash: version(draft),
    openingHash: version(draft, true),
    orders: p.orders.map((o) => ({
      ...o,
      event: undefined,
      measured: undefined,
      pixelClaimed: undefined,
      metaNext: undefined,
      session: undefined,
      intent: undefined,
      approval: undefined,
    })),
    jobs: p.jobs.map((j) => ({
      ...j,
      burn: j.snapshot.captions === "burn",
      coverOptions:
        j.kind === "final" && j.status === "ready"
          ? Array.from(new Set(j.snapshot.scenes.map((s) => s.photo)))
          : undefined,
      deliveryRecipient: j.kind === "final" ? j.snapshot.name : undefined,
      snapshot: undefined,
      attemptId: undefined,
    })),
    grants: p.grants.map((g) => ({
      ...g,
      pin: undefined,
      protectedByPin: !!g.pin,
      hash: undefined,
      claims: g.claims
        ?.filter((c) => c.until > Date.now())
        .map((c) => ({ ...c, actor: "" })),
    })),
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
  p: Pick<Project, "consent" | "campaign" | "demo" | "journey" | "attribution" | "adminTest">,
  name: EventKey,
  extra: Pick<EventRow, "ms" | "path" | "value" | "currency" | "device"> = {},
  id = uid(),
) {
  if (p.adminTest || !p.consent || !analyticsEvents.includes(name)) return;
  const row: EventRow = {
    event: name,
    at: Date.now(),
    scope: scope(p),
    campaign: campaigns.includes(p.campaign) ? p.campaign : "",
    journey:
      p.journey && /^[a-f0-9]{64}$/.test(p.journey) ? p.journey : undefined,
    attribution: attribution(p.attribution),
    path: publicPath(extra.path),
    device: extra.device,
    ms: Number.isFinite(extra.ms)
      ? Math.max(0, Math.min(3600000, Math.round(extra.ms!)))
      : undefined,
    value: Number.isFinite(extra.value) ? extra.value : undefined,
    currency:
      extra.currency && ["usd", "cad", "eur"].includes(extra.currency)
        ? extra.currency
        : undefined,
  };
  // Retried receipts keep their original timestamp. Measurement outages must
  // never turn a successful checkout, upload or render into a customer error.
  await change<EventRow, void>(
    "event",
    digest("event:" + name + ":" + id),
    (v) => [v ?? row, undefined],
  ).catch(() => {});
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
// A buyer may have used the last free render for the checkout proof. Keep a
// small, separate allowance for reviewing the paid cut within the worker cap.
export function reviewLimit(p: Project) {
  return limits.freeRenders + (p.orders.some(o => o.status === "paid" && o.finishWithAI) ? 4 : 0);
}
export function schedule(
  p: Project,
  kind: Job["kind"],
  draft = p.draft,
  order?: string,
  directorSeconds?: number,
) {
  const hash = (directorSeconds ? "director:" : "") + version(draft, kind === "opening");
  const existing = p.jobs.find(
    (j) =>
      j.hash === hash &&
      j.kind === kind &&
      j.order === order &&
      j.status !== "cancelled",
  );
  if (existing) return existing;
  if (kind === "final")
    ensure(!p.jobs.some(j => j.director && (j.status === "running" || j.status === "queued")),
      "Your AI film is in production. Wait for it to finish before exporting another version.", 409);
  if (kind !== "final" && !directorSeconds)
    ensure(
      p.jobs.filter((j) => j.kind !== "final").length <
        (kind === "proof" ? reviewLimit(p) : limits.freeRenders),
      "Preview limit reached. Keep editing with browser playback.",
      429,
    );
  let snap = structuredClone(draft);
  if (kind === "opening") snap.scenes = snap.scenes.slice(0, 1);
  if (voiceOf(snap)) {
    // A paid render always uses the exact take the owner reviewed. Never
    // contact a speech service from the worker or a payment webhook.
    const proof =
      kind === "final" &&
      p.jobs.find(
        (j) =>
          j.kind === "proof" &&
          j.hash === hash &&
          j.status === "ready" &&
          j.reviewedAt,
      );
    if (proof) snap.scenes = structuredClone(proof.snapshot.scenes);
    else {
      const voiced = withReadings(snap, readingsFor(p, snap));
      for (const [i, scene] of snap.scenes.entries()) {
        if (canRead(scene, p.assets))
          ensure(
            voiced.scenes[i].voice,
            "Finish preparing the AI voice or choose no AI voice.",
            409,
          );
      }
      snap = voiced;
    }
  }
  const job: Job = {
    ...(directorSeconds ? { director: { seconds: directorSeconds } } : {}),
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
export function entitledOrder(p: Project) {
  return p.orders.find(fulfilled);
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
    !p.adminTest &&
      status !== "test" &&
      o &&
      o.status !== "test" &&
      amount === o.amount &&
      currency === (o.currency ?? "usd"),
    "Order mismatch.",
    400,
  );
  if (
    o.status === "refunded" ||
    (status === "paid" &&
      (o.status === "expired" ||
        p.orders.some(
          (other) =>
            other.id !== id && ["pending", "paid"].includes(other.status),
        ))) ||
    o.status === status ||
    (o.status === "paid" && status !== "refunded")
  )
    return false;
  o.status = status;
  if (status === "paid") {
    o.paid = Date.now();
    o.intent = intent;
    p.expires = Date.now() + day * o.approval.days;
    // The owner can opt into a second review after payment. Never send
    // personal content to an AI provider from a payment webhook.
    if (!o.finishWithAI) schedule(p, "final", o.approval, id);
  }
  if (status === "refunded") {
    refundFunding(p);
    p.grants = p.grants.filter((g) => g.kind !== "gift");
    for (const j of p.jobs) if (j.order === id || j.director) j.status = "cancelled";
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
      market: o.market ?? "US",
      catalog: o.catalog ?? "original",
      language: p.consent ? (o.approval.language ?? "en") : undefined,
      occasion: p.consent ? o.approval.occasion : undefined,
      attribution: p.consent ? attribution(p.attribution) : undefined,
      funded: o.funded ?? 0,
      delivered: o.delivered,
    });
    await event(
      p,
      status === "paid" ? "payment" : "refund",
      { value: amount / 100, currency },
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
function submitted(p: Project, id: string) {
  return p.queue.some((c) => [c.voice, c.photo, c.clip].includes(id));
}
export function allowedFile(
  p: Project,
  s: Session,
  id: string,
  download: boolean,
  book = false,
) {
  authorized(p, s);
  ensure(s.scope !== "invite");
  if (s.scope === "owner") {
    const a = p.assets.find((a) => a.id === id);
    if (a && (!a.guest || submitted(p, id))) return a.format;
  } else if (s.scope === "gift" && book) {
    const g = grantFor(p, s);
    const order = entitledOrder(p);
    const j = p.jobs.find(
      (j) =>
        j.id === g.job &&
        j.kind === "final" &&
        j.status === "ready" &&
        j.order === order?.id,
    );
    if (order && j && (!download || (g.download && activeTerms(p).offline))) {
      const a = p.assets.find((a) => a.id === id);
      const approved = p.queue.some(
        (c) =>
          c.state === "bonus" &&
          [c.voice, c.photo, c.clip].includes(id) &&
          (c.kind === "memory" || (c.epilogue && c.giftJob === j.id)),
      );
      if (
        a &&
        (approved ||
          (id === g.cover && !a.guest && a.kind === "photo") ||
          (!a.guest &&
            activeTerms(p).book &&
            ["photo", "video"].includes(a.kind) &&
            bookPhotos(projectBook(j.snapshot)).has(id)))
      )
        return a.format;
    }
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
  if (job.kind === "final") ensure(job.order && entitledOrder(p)?.id === job.order);
  return job.vtt === id ? "text/vtt" : "video/mp4";
}
export function newOrder(p: Project, testSession?: Session, hasMaster = false): Order {
  if (testSession) {
    requireTestOwner(p, testSession);
    ensure(!hasFunding(p) && !p.orders.length);
  } else ensure(!p.adminTest);
  const hash = version(p.draft);
  const pending = p.orders.find(
    (o) => o.hash === hash && o.status === "pending",
  );
  if (pending) return pending;
  ensure(
    !p.orders.some(editionLocked),
    "Complete or cancel your existing checkout first.",
    409,
  );
  const q = quote(p.draft);
  const o: Order = {
    id: uid(),
    hash,
    status: testSession ? "test" : "pending",
    amount: testSession ? 0 : applyFunding(p, q.amount, q.currency),
    funded: funded(p),
    currency: q.currency,
    market: q.market,
    catalog: catalogVersion,
    measured: !testSession && !!p.consent && !p.demo && !!p.journey,
    terms: structuredClone(offers[p.draft.tier]),
    tier: p.draft.tier,
    created: Date.now(),
    approval: structuredClone(p.draft),
    event: token(),
  };
  p.orders.push(o);
  if (testSession) {
    p.expires = Date.now() + day * o.approval.days;
    if (!hasMaster) schedule(p, "final", o.approval, o.id);
  }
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
  if (p.email) {
    const key = p.adminTest && p.user
      ? testAccount(p.email, p.user)
      : digest(p.email);
    await change<{ pid: string }, void>("account", key, (v) => [
      v?.pid === pid ? undefined : v,
      undefined,
    ]);
  }
  const objects = keys(old || p);
  if (cloud)
    for (const t of p.tickets)
      await set("reap", t.id, { at: t.expires + 60000 });
  await set("deletion", pid, { at: Date.now(), pending: true, keys: objects });
  await remove(objects);
  await set("deletion", pid, { at: Date.now(), pending: false });
}
