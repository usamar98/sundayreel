import { change, cloud, get, list, set } from "./db";
import { production } from "./domain";
import type { Project } from "./model";
import { nextJob, priority } from "./render-jobs";
import { workerIdentity } from "./worker-identity";
import { testMailbox } from "./admin-test";
import { customerRendering, freeWorkerMode } from "./hosted-policy";
import { availableRenders } from "./hosted-budget";
import { motionEnabled } from "./fal";

type Beat = { at: number; trigger?: string; director?: boolean };

export function hostedEnabled() {
  return !!(
    cloud &&
    production(process.env) &&
    workerIdentity.subject &&
    workerIdentity.issuer &&
    process.env.DISABLE_HOSTED_RENDERER !== "1"
  );
}

// A test draft must still belong to the configured tester, even when every
// customer can use the queue. A customer flag can never authorize a test.
export function eligibleForCloud(p: Project) {
  return (
    (p.adminTest
      ? !!p.email && p.email === testMailbox() && !!p.user
      : customerRendering()) &&
    p.expires > Date.now() &&
    !!p.rights
  );
}

export async function cloudOnline(admin: boolean) {
  if (!hostedEnabled() || (!admin && !customerRendering())) return false;
  const beat = await get<Beat>("system", "hosted-worker");
  return !!beat && beat.at > Date.now() - 11 * 60_000;
}

export async function directorOnline() {
  const beat = await get<Beat>("system","hosted-worker");
  return !!beat?.director && beat.at > Date.now() - 11 * 60_000;
}
export async function pulse(trigger?: string, director = false) {
  await set("system", "hosted-worker", { at: Date.now(), trigger, director });
}

// Optional animation uses the web app's existing, consent-checked fal
// credentials. The remote FFmpeg machine never receives provider keys.
export async function progressMotion(project?: Project) {
  if (!hostedEnabled() || !motionEnabled()) return;
  const { motionDue, processMotion } = await import("../worker/motion");
  const pending = project
    ? [{ data: project }]
    : await list<Project>("project", true);
  const match = pending.find(
    ({ data: p }) => eligibleForCloud(p) && p.motions?.some(motionDue),
  );
  if (match) await processMotion(match.data.id);
}

export async function nextRemote(director = true) {
  const pending = await list<Project>("project", true);
  const queue = pending.flatMap(({ id, data: p }) => {
    const job = eligibleForCloud(p) && nextJob(p, director);
    return job ? [{ id, job }] : [];
  });
  if (!queue.length) return;
  const fits = freeWorkerMode() ? await availableRenders() : undefined;
  return queue
    .sort((a, b) => priority(a.job, b.job))
    .find(({ id, job }) => !fits || job.attempts >= 3 || fits(id, job))?.id;
}

// A short-lived, trigger-only grant avoids a persistent Trigger.dev secret in
// the web application. A failed wake-up is recovered by the scheduled sweep.
export async function wakeWorker() {
  if (!hostedEnabled()) return;
  const beat = await get<Beat>("system", "hosted-worker");
  if (
    !beat?.trigger ||
    beat.at < Date.now() - 10 * 60_000 ||
    !(await nextRemote())
  )
    return;
  const wake = await change<number, boolean>("system", "hosted-wake", (last) =>
    last && last > Date.now() - 4_000 ? [last, false] : [Date.now(), true],
  );
  if (!wake) return;
  await fetch(
    "https://api.trigger.dev/api/v1/tasks/" +
      workerIdentity.render +
      "/trigger",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + beat.trigger,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ payload: {} }),
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    },
  );
}
