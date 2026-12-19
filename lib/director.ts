import { requireTestOwner } from "./admin-test";
import { activeTerms } from "./catalog";
import { reserveRender } from "./commerce";
import { ensure, get, local, limit, day } from "./db";
import { directorAccess, directorCents, directorEnabled } from "./film-ai";
import { releaseRender } from "./hosted-budget";
import type { Project, Session } from "./model";
import { entitledOrder, newOrder, schedule, update, version } from "./projects";
import { measureDelivery } from "./render-jobs";
import { projectRequirements, timeline } from "./timeline";
import { cloudOnline, directorOnline } from "./worker-service";

export function prepareDirector(
  p: Project,
  s: Session,
  body: Record<string, unknown>,
  enabled = directorEnabled,
) {
  ensure(
    s.pid === p.id &&
      s.scope === "owner" &&
      directorAccess(p) &&
      body.permission === true,
  );
  if (p.adminTest) requireTestOwner(p, s);
  const seconds = activeTerms(p).from;
  ensure(
    enabled(seconds) && activeTerms(p).to === seconds,
    "AI film generation is unavailable.",
    503,
  );
  ensure(
    p.revision === body.revision &&
      !projectRequirements(p).length &&
      timeline(p.draft).at(-1)?.end === seconds,
    "Review the current storyboard first.",
    409,
  );
  ensure(
    p.draft.scenes.every(
      (s) =>
        !s.clip &&
        !s.pair &&
        p.assets.some(
          (a) =>
            a.id === s.photo &&
            a.kind === "photo" &&
            !a.guest &&
            (!a.restoration || a.restoration.approved),
        ),
    ),
    "Use single photographs for a fully generated film.",
    422,
  );
  const prior = p.jobs.find((j) => j.director);
  const hash = "director:" + version(p.draft);
  if (prior) {
    ensure(prior.hash === hash, "This film already has an AI version.", 409);
    if (prior.status !== "failed") return prior;
    ensure(
      body.retry === prior.id && prior.attempts < 2,
      "Review the failed generation before retrying.",
      409,
    );
    prior.status = "queued";
    prior.director = { seconds };
    prior.done = 0;
    prior.attemptId = undefined;
    prior.lease = 0;
    return prior;
  }
  return schedule(p, "proof", p.draft, undefined, seconds);
}

export async function queueDirector(
  p: Project,
  s: Session,
  body: Record<string, unknown>,
) {
  const candidate = prepareDirector(structuredClone(p), s, body);
  if (p.jobs.some((j) => j.id === candidate.id && j.status !== "failed"))
    return { id: candidate.id };
  ensure(
    !local && (await cloudOnline(!!p.adminTest)) && (await directorOnline()),
    "AI film generation is unavailable.",
    503,
  );
  const spent = await get<number>(
    "budget",
    new Date().toISOString().slice(0, 10),
  );
  ensure(
    (spent ?? 0) + directorCents(candidate.director!.seconds) <=
      Number(process.env.DAILY_CAP_CENTS),
    "Today’s processing budget is full. Use the browser preview or try tomorrow.",
    429,
  );
  await limit("director:" + p.email, 6, day);
  // Share the daily admin export allowance with ordinary films. Opening a new
  // test project must not reset the number of eligible hosted exports.
  await reserveRender("final", !!p.adminTest, p.id, candidate.hash, entitledOrder(p)?.hash);
  return update(p.id, (v) => ({ id: prepareDirector(v, s, body).id }), s);
}

// Promote the exact private master the owner watched. No second generation,
// new Stripe session or transfer of media to a public bucket.
export async function acceptDirector(
  s: Session,
  id: string,
  approved: boolean,
) {
  ensure(s.scope === "owner" && approved);
  const result = await update(
    s.pid,
    (p) => {
      if (p.adminTest) requireTestOwner(p, s);
      const j = p.jobs.find((j) => j.id === id);
      ensure(
        j?.director && j.status === "ready" && j.output && j.vtt && p.rights,
      );
      if (j.kind === "final") {
        ensure(j.order && entitledOrder(p)?.id === j.order);
        return;
      }
      ensure(
        j.kind === "proof" &&
          j.hash === "director:" + version(p.draft) &&
          !projectRequirements(p).length &&
          directorAccess(p),
        "Review the current storyboard first.",
        409,
      );
      const order = p.adminTest ? newOrder(p, s, true) : entitledOrder(p);
      ensure(order && order.tier === p.draft.tier);
      j.kind = "final";
      j.reviewedAt = order.delivered = Date.now();
      j.order = order.id;
      j.hash = version(p.draft);
      return { p, order };
    },
    s,
  );
  if (result) {
    await measureDelivery(result.p, result.order);
    await releaseRender(s.pid, "final", result.order.hash).catch(() => {});
  }
  return { id };
}
