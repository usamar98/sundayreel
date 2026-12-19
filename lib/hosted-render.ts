import { z } from "zod";
import { bridgeInput, checkDirector, prepareReferences, signalDirector } from "./director-bridge";
import { usage } from "./projects";
import { change, ensure, get, list, set, token } from "./db";
import type { Project } from "./model";
import { bucket, remove } from "./store";
import { workerIdentity } from "./worker-identity";
import { eligibleForCloud, nextRemote, pulse } from "./worker-service";
import { freeWorkerMode } from "./hosted-policy";
import { startRender, settleRender } from "./hosted-budget";
import {
  advance,
  claimNext,
  current,
  cutFor,
  failRender,
  finish,
  recordTime,
  type Output,
} from "./render-jobs";

type Lease = {
  references?: string[];
  session?: string;
  pid: string;
  run: string;
  started: number;
  until: number;
  result: Output;
};
const kind = "render-lease";
const uploads = (output: Output) =>
  Object.values(output).filter((value): value is string => !!value);

const payload = z
  .object({
    operation: z.enum([
      "test-upload",
      "test-verify",
      "test-remove",
      "pulse",
      "claim",
      "director-signal",
      "progress",
      "targets",
      "complete",
      "failed",
    ]),
    trigger: z.string().min(20).max(8192).optional(),
    director: z.literal(true).optional(),
    signal: bridgeInput.optional(),
    key: z
      .string()
      .regex(/^[\w-]{43}$/)
      .optional(),
    done: z.number().int().min(0).max(50).optional(),
    bytes: z.number().int().min(5000).max(524288000).optional(),
  })
  .strict();

async function claim(run: string, director = false) {
  const pid = await nextRemote(director);
  if (!pid) return null;
  const job = await claimNext(pid, eligibleForCloud, director);
  if (!job) return null;
  const { p, j, key } = job;
  try {
    if (freeWorkerMode()) await startRender(pid, j, key);
    if (j.kind === "final")
      ensure(
        j.order &&
          p.orders.some(
            (order) =>
              order.id === j.order &&
              order.status === (p.adminTest ? "test" : "paid"),
          ),
      );
    const cut = cutFor(p, j);
    const ids = [
      ...new Set(
        cut.draft.scenes
          .flatMap((s) => j.director ? [s.voice] : [s.photo, s.pair, s.voice, s.clip])
          .filter((id): id is string => !!id),
      ),
    ];
    const { data } = ids.length ? await bucket().createSignedUrls(ids, 600) : { data: [] };
    ensure(data && data.length === ids.length);
    const inputs: Record<string, string> = {};
    for (const entry of data) {
      ensure(
        entry.path &&
          ids.includes(entry.path) &&
          entry.signedUrl &&
          !entry.error,
      );
      inputs[entry.path] = entry.signedUrl;
    }
    const result = {
      output: token(),
      vtt: token(),
      vertical: cut.vertical ? token() : undefined,
    };
    const started = Date.now();
    await set(kind, key, {
      pid,
      run,
      started,
      until: started + 25 * 60_000,
      result,
    } satisfies Lease);
    const references = j.director ? await prepareReferences(p,j,async ids=>{
      await change<Lease,void>(kind,key,lease=>{
        ensure(lease && lease.run===run);
        return [{...lease,references:ids},undefined];
      });
    }) : undefined;
    return { key, cut, inputs, references };
  } catch (e) {
    await failRender(pid, key);
    if (freeWorkerMode()) await settleRender(key).catch(() => {});
    throw e;
  }
}

// Signed upload grants last up to two hours. Reap abandoned outputs only
// after the last possible write. A committed film survives lost responses.
async function reap() {
  const leases = await list<Lease>(kind);
  for (const { id, data: lease } of leases
    .filter((r) => r.data.until < Date.now())
    .slice(0, 20)) {
    const project = await get<Project>("project", lease.pid);
    if(lease.references) await remove(lease.references);
    if (!project?.jobs.some((j) => j.output === lease.result.output))
      await remove(uploads(lease.result));
    await set(kind, id, undefined);
  }
}

async function targets(key: string, result: Output) {
  // Extend cleanup before issuing any URL so interruptions never leave a
  // permanent object. These are create-only random keys, never input paths.
  await change<Lease, void>(kind, key, (lease) => {
    ensure(lease);
    return [{ ...lease, until: Date.now() + 125 * 60_000 }, undefined];
  });
  const signed = await Promise.all(
    Object.entries(result).map(async ([name, id]) => {
      const { data } = await bucket().createSignedUploadUrl(id!);
      ensure(data?.signedUrl);
      return [name, data.signedUrl];
    }),
  );
  return Object.fromEntries(signed);
}

async function verifyOutput(result: Output, bytes: number) {
  await Promise.all(
    Object.entries(result).map(async ([name, id]) => {
      const { data } = await bucket().info(id!);
      const size = Number(data?.size ?? data?.metadata?.size);
      ensure(data && size > 0 && (name !== "output" || size === bytes));
      const mime = data.contentType ?? data.metadata?.mimetype;
      ensure(
        mime?.split(";")[0] === (name === "vtt" ? "text/vtt" : "video/mp4"),
      );
    }),
  );
}

export async function workerRequest(
  actor: { task: string; run: string },
  input: unknown,
) {
  const { operation, key, trigger, done, bytes, director, signal } = payload.parse(input);
  // A manual encoder diagnostic can only create fresh, short-lived test
  // objects. It cannot claim a job or specify an existing file to read.
  if (actor.task === workerIdentity.check) {
    if (operation === "test-upload") {
      const id = token(),
        started = Date.now();
      const result = { output: token(), vtt: token() };
      await set(kind, id, {
        run: actor.run,
        pid: "",
        started,
        result,
        until: started + 125 * 60_000,
      } satisfies Lease);
      return { key: id, urls: await targets(id, result) };
    }
    ensure(key);
    const lease = await get<Lease>(kind, key);
    ensure(
      lease &&
        lease.pid === "" &&
        lease.run === actor.run &&
        lease.until > Date.now(),
    );
    if (operation === "test-remove") {
      await remove(uploads(lease.result));
      await set(kind, key, undefined);
      return {};
    }
    ensure(operation === "test-verify" && bytes);
    await verifyOutput(lease.result, bytes);
    const { data } = await bucket().createSignedUrls([lease.result.output], 60);
    ensure(data?.[0].signedUrl);
    return { url: data[0].signedUrl };
  }
  if (operation === "pulse") {
    ensure(actor.task === workerIdentity.poll);
    const pending = !!(await nextRemote(!!director));
    await pulse(trigger,director);
    await reap().catch(() => {});
    return { pending };
  }
  ensure(actor.task === workerIdentity.render);
  if (operation === "claim") return claim(actor.run,director);
  ensure(key);
  const lease = await get<Lease>(kind, key);
  ensure(lease && lease.run === actor.run && lease.until > Date.now());
  const { pid, result } = lease;
  const p = await get<Project>("project", pid);
  ensure(p && eligibleForCloud(p));
  const j = current(p, key);
  if (operation === "director-signal") {
    ensure(signal && lease.references?.length);
    const answer=await signalDirector(p,key,signal,lease.session);
    if(signal.path==="session"){
      await change<Lease,void>(kind,key,entry=>{
        ensure(entry && !entry.session && entry.run===actor.run);
        return [{...entry,session:answer.session_id},undefined];
      });
    }
    return answer;
  }
  if(j.director && operation!=="failed"){
    checkDirector(p,j);
    if(operation!=="progress") ensure(lease.session && j.director.started);
  }
  if (operation === "progress") {
    ensure(done !== undefined);
    await advance(pid, key, done);
    return {};
  }
  if (operation === "targets") {
    ensure(j.done === j.total);
    return targets(key, result);
  }
  if (operation === "complete") {
    ensure(bytes);
    await verifyOutput(result, bytes);
    await finish(pid, key, result, bytes);
    if(j.director) await usage(p,"fal_director_estimate",j.director.seconds,"requested seconds",0.05).catch(()=>{});
    await (async()=>{
      if(lease.references) await remove(lease.references);
      await set(kind,key,undefined);
    })().catch(()=>{});
  } else {
    ensure(operation === "failed");
    await failRender(pid, key);
    if(lease.references) await remove(lease.references).catch(()=>{});
  }
  if (freeWorkerMode()) await settleRender(key).catch(() => {});
  await recordTime(p, j, lease.started).catch(() => {});
  return {};
}
