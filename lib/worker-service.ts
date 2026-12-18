import { change, cloud, get, list, set } from "./db";
import { production } from "./domain";
import type { Project } from "./model";
import { due } from "./render-jobs";
import { workerIdentity } from "./worker-identity";
import { testMailbox } from "./admin-test";

type Beat = { at: number; trigger?: string };

export function hostedEnabled() {
  return !!(
    cloud &&
    production(process.env) &&
    workerIdentity.subject &&
    workerIdentity.issuer &&
    process.env.DISABLE_HOSTED_RENDERER !== "1"
  );
}

// Only the isolated test project is enabled on the free worker by default.
// Customer delivery requires a deliberate rollout with a configured budget.
export function eligibleForCloud(p: Project) {
  return (
    (p.adminTest
      ? !!p.email && p.email === testMailbox() && !!p.user
      : process.env.TRIGGER_ENABLE_CUSTOMERS === "1") &&
    p.expires > Date.now() &&
    !!p.rights
  );
}

export async function cloudOnline(admin: boolean) {
  if (
    !hostedEnabled() ||
    (!admin && process.env.TRIGGER_ENABLE_CUSTOMERS !== "1")
  )
    return false;
  const beat = await get<Beat>("system", "hosted-worker");
  return !!beat && beat.at > Date.now() - 11 * 60_000;
}

export async function pulse(trigger?: string) {
  await set("system", "hosted-worker", { at: Date.now(), trigger });
}

// Optional animation uses the web app's existing, consent-checked fal
// credentials. The remote FFmpeg machine never receives provider keys.
export async function progressMotion(project?: Project) {
  if (!hostedEnabled()) return;
  const { motionDue, processMotion } = await import("../worker/motion");
  const pending = project
    ? [{ data: project }]
    : await list<Project>("project", true);
  const match = pending.find(
    ({ data: p }) => eligibleForCloud(p) && p.motions?.some(motionDue),
  );
  if (match) await processMotion(match.data.id);
}

export async function nextRemote() {
  const pending = await list<Project>("project", true);
  return pending
    .filter(({ data: p }) => eligibleForCloud(p) && p.jobs.some(due))
    .sort((a, b) => {
      const created = (p: Project) => p.jobs.find(due)!.created;
      return created(a.data) - created(b.data);
    })[0]?.id;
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
