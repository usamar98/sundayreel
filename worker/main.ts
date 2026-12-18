import { mkdir, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { motionEnabled } from "../lib/fal";
import { motionDue, processMotion } from "./motion";
import { checkWorker } from "./render";
import { encode } from "./encode";
import { day, ensure, get, list, root, local, set, token } from "../lib/db";
import { purge, update } from "../lib/projects";
import { load, put, remove } from "../lib/store";
import { advance, claimNext, cutFor, due, failRender, finish, recordTime } from "../lib/render-jobs";
import type { Project, Session } from "../lib/model";
import { metaPurchase } from "../lib/commerce";
const work = local ? path.join(root, "work") : path.join(tmpdir(), "reel-work");
const sleep = (n: number) => new Promise((resolve) => setTimeout(resolve, n));

async function processNext(pid: string) {
  const claim = await claimNext(pid);
  if (!claim) return;
  const { p, j, key } = claim;
  const started = Date.now();
  const created: string[] = [];
  try {
    if (local && process.env.TEST_RENDER_FAILURE === "1" && j.kind === "final")
      throw Error("Fixture failure");
    const cut = cutFor(p, j);
    const result = {
      output: token(),
      vtt: token(),
      vertical: cut.vertical ? token() : undefined,
    };
    const bytes = await encode(work, cut, {
      load,
      progress: (done) => advance(pid, key, done),
      save: async (kind, bytes, type) => {
        const id = result[kind];
        ensure(id);
        created.push(id);
        await put(id, bytes, type);
      },
    });
    await finish(pid, key, result, bytes);
  } catch {
    await remove(created).catch(() => {});
    await failRender(pid, key).catch(() => {});
  } finally {
    await recordTime(p, j, started);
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
