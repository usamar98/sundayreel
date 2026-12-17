import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
  readdir,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { motionEnabled } from "../lib/fal";
import { motionDue, processMotion } from "./motion";
import { checkWorker, render } from "./render";
import {
  change,
  day,
  ensure,
  get,
  list,
  root,
  local,
  set,
  token,
} from "../lib/db";
import { event, purge, update, usage } from "../lib/projects";
import { load, put, remove } from "../lib/store";
import { activeTerms } from "../lib/catalog";
import type { Project, Job, Session } from "../lib/model";
import { metaPurchase } from "../lib/commerce";
const work = local ? path.join(root, "work") : path.join(tmpdir(), "reel-work");
const sleep = (n: number) => new Promise((resolve) => setTimeout(resolve, n));
const due = (j: Job) =>
  j.status === "queued" || (j.status === "running" && j.lease < Date.now());
async function jobFor(pid: string) {
  const key = token();
  return update(pid, (p) => {
    const j = p.jobs.find(due);
    if (!j) return;
    if (j.attempts >= 3) {
      j.status = "failed";
      return;
    }
    j.attemptId = key;
    j.lease = Date.now() + 240000;
    j.attempts++;
    j.done = 0;
    j.status = "running";
    return { j, p, key };
  });
}
async function processNext(pid: string) {
  const claim = await jobFor(pid);
  if (!claim) return;
  const { p, j, key } = claim;
  const started = Date.now();
  const dir = await mkdtemp(path.join(work, "render-"));
  const files = new Map<string, string>(),
    created: string[] = [];
  const signal = AbortSignal.timeout(900000);
  const output = token(),
    vtt = token();
  const terms = activeTerms(p);
  const vertical =
    j.kind === "final" && terms.vertical
      ? token()
      : undefined;
  function current(project: Project) {
    const active = project.jobs.find((job) => job.attemptId === key);
    ensure(active?.status === "running");
    return active;
  }
  const rate = process.env.RENDER_USD_PER_SECOND
    ? Number(process.env.RENDER_USD_PER_SECOND)
    : null;
  let committed = false;
  try {
    if (local && process.env.TEST_RENDER_FAILURE === "1" && j.kind === "final")
      throw Error("Fixture failure");
    for (const s of j.snapshot.scenes) {
      for (const id of [s.photo, s.pair, s.voice,s.clip]) {
        if (!id || files.has(id)) continue;
        const a = p.assets.find((a) => a.id === id && !a.guest);
        ensure(a);
        const file = path.join(dir, id);
        await writeFile(file, await load(id));
        files.set(id, file);
      }
    }
    const opts = {
      d: j.snapshot,
      dir,
      files,
      signal,
      height: j.kind === "final" ? terms.height : 360,
      progress: async (n: number) => {
        await update(pid, (project) => {
          const active = current(project);
          active.done = n;
          active.lease = Date.now() + 240000;
        });
      },
    };
    const result = await render(opts);
    const portrait = vertical
      ? await render({ ...opts, vertical: true, progress: undefined })
      : null;
    await update(pid, (project) => {
      current(project);
    });
    const buf = await readFile(result.file);
    created.push(output, vtt);
    await put(output, buf, "video/mp4");
    await put(vtt, Buffer.from(result.captions), "text/vtt");
    if (portrait && vertical) {
      created.push(vertical);
      await put(vertical, await readFile(portrait.file), "video/mp4");
    }
    const done = await update(pid, (project) => {
      Object.assign(current(project), {
        output,
        vtt,
        vertical,
        status: "ready",
      });
      const order = project.orders.find((o) => o.id === j.order);
      if (order && !order.delivered) order.delivered = Date.now();
      return { project, order };
    });
    committed = true;
    if(j.kind==="opening")await event(done.project,"preview_ready",{ms:Date.now()-j.created},j.id);
    if (done.order && !done.project.adminTest && done.order.status === "paid") {
      await change<Record<string, unknown>, void>(
        "ledger",
        done.order.id,
        (row) => [{ ...row, delivered: done.order!.delivered }, undefined],
      );
      await event(
        done.project,
        "delivery",
        {},
        done.order.event + "-delivered",
      );
    }
    await usage(p, "storage", buf.length, "bytes");
  } catch {
    if (!committed) {
      await remove(created).catch(() => {});
      await update(pid, (project) => {
        const job = current(project);
        job.status = job.attempts < 3 ? "queued" : "failed";
      }).catch(() => {});
      if(j.attempts>=3){
        await event(p, "technical_failure",{},j.id);
        await usage(p,"render_failure",1,"failed attempts",0,j.attempts-1);
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
    await usage(
      p,
      j.kind,
      (Date.now() - started) / 1000,
      "worker seconds",
      rate,
      j.attempts - 1,
    );
  }
}
async function cleanup() {
  for (const { id, data } of await list<{ at: number; pid?: string }>("reap")) {
    if (data.at > Date.now()) continue;
    const p = data.pid ? await get<Project>("project", data.pid) : undefined;
    if (!p?.assets.some((a) => a.original === id)) await remove([id]);
    await set("reap", id, undefined);
  }
  if (local) {
    const mailbox = path.join(root, "mail");
    for (const name of await readdir(mailbox).catch(() => [] as string[])) {
      if (
        /^[0-9a-f]{64}\.txt$/.test(name) &&
        !(await get("magic", name.slice(0, 64)))
      )
        await unlink(path.join(mailbox, name)).catch(() => {});
    }
  }
  for (const { data: p } of await list<Project>("project")) {
    if (p.expires <= Date.now()) {
      await purge(p.id);
      continue;
    }
    for (const o of p.orders)
      if (!p.adminTest && o.status === "paid" && p.consent && !o.metaSent)
        await metaPurchase(p, o).catch(() => {});
    const expired = p.tickets.filter((t) => t.expires < Date.now());
    if (expired.length) {
      await update(p.id, (v) => {
        v.tickets = v.tickets.filter((t) => t.expires > Date.now());
      });
      await remove(expired.flatMap((t) => [t.id, t.asset]));
    }
  }
  for (const { id, data } of await list<{ pending: boolean; keys: string[] }>(
    "deletion",
  ))
    if (data.pending) {
      if (await get("project", id)) await purge(id);
      else {
        await remove(data.keys);
        await set("deletion", id, { pending: false, at: Date.now() });
      }
    }
  for (const kind of [
    "session",
    "limit",
    "magic",
    "grant",
    "orderRef",
    "intent",
    "erase",
    "account",
  ]) {
    for (const { id, data } of await list<Session>(kind))
      if (
        data.until < Date.now() ||
        (data.pid && !(await get("project", data.pid)))
      )
        await set(kind, id, undefined);
  }
  for (const kind of ["event", "usage"])
    for (const { id, data } of await list<{ at: number }>(kind))
      if (data.at < Date.now() - day * 90) await set(kind, id, undefined);
}
async function run() {
  await mkdir(work, { recursive: true });
  await checkWorker();
  const beat = () => set("system", "worker", { at: Date.now(), motion: motionEnabled() });
  await beat();
  const timer = setInterval(() => {
    void beat().catch(() => {});
  }, 10000);
  console.log("Media worker ready");
  let next = 0;
  do {
    try {
      if (Date.now() > next) {
        await cleanup();
        next = Date.now() + 60000;
      }
      const queue = await list<Project>("project", true);
      const item = queue.find(
        ({ data: p }) => p.expires > Date.now() && p.jobs.some(due),
      );
      const photo = queue.find(
        ({ data: p }) => p.expires > Date.now() && p.motions?.some(motionDue),
      );
      if (item) await processNext(item.id);
      else if (photo) await processMotion(photo.id);
      else if (!process.argv.includes("--once")) await sleep(650);
    } catch {
      console.error("Worker operation interrupted. Retrying safely.");
      await sleep(2000);
    }
  } while (!process.argv.includes("--once"));
  clearInterval(timer);
}
run().catch(() => {
  console.error("Worker could not start. Check the database and FFmpeg.");
  process.exitCode = 1;
});
