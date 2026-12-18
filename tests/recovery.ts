import { spawnSync } from "node:child_process";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { append } from "../lib/timeline";
async function run() {
  process.env.REEL_DATA = path.resolve(".private", "qa-" + randomUUID());
  process.env.REEL_MODE = "local";
  const { project, settle, newOrder, schedule, purge, keys } =
    await import("../lib/projects");
  const { get, set, local, token } = await import("../lib/db");
  const { put, disk } = await import("../lib/store");
  const { access } = await import("node:fs/promises");
  assert(local);
  const p = project();
  p.draft.tier = "short";
  p.draft.name = "Test";
  for (let i = 0; i < 4; i++) {
    const id = token();
    await put(id, await readFile("public/stills/" + i + ".webp"), "image/webp");
    p.assets.push({ id, kind: "photo", seconds: 0, format: "image/webp" });
    p.draft = append(p.draft, id, "Technical recovery fixture.");
    if (i) p.draft.scenes[i].hold = 10;
  }
  const order = newOrder(p);
  settle(p, order.id, "paid", order.amount, order.currency ?? "usd");
  await set("project", p.id, p);
  function runWorker(fail = false) {
    const res = spawnSync(
      process.execPath,
      ["--import", "tsx", "worker/main.ts", "--once"],
      {
        env: { ...process.env, TEST_RENDER_FAILURE: fail ? "1" : "0" },
        timeout: 180000,
        windowsHide: true,
        encoding: "utf8",
      },
    );
    assert.equal(res.status, 0, res.stderr);
  }
  for (let i = 0; i < 3; i++) runWorker(true);
  const failed = (await get<typeof p>("project", p.id))!;
  assert.equal(failed.jobs[0].status, "failed");
  failed.jobs[0].attempts = 0;
  failed.jobs[0].status = "queued";
  await set("project", p.id, failed);
  runWorker();
  const restored = (await get<typeof p>("project", p.id))!;
  assert.equal(restored.jobs[0].status, "ready");
  assert.equal(restored.jobs.length, 1);
  assert.equal(restored.orders.length, 1);
  assert.equal(restored.jobs[0].order, order.id);
  const stored = keys(restored);
  assert(stored.length >= 6);
  for (const key of stored) await access(disk(key));
  schedule(restored, "proof");
  await set("project", p.id, restored);
  await purge(p.id);
  runWorker();
  assert.equal(await get("project", p.id), undefined);
  for (const key of stored)
    await assert.rejects(access(disk(key)), { code: "ENOENT" });
  console.log("Removed", stored.length, "source and derivative files from the private vault.");
  console.log(
    "Three failed attempts, recovery on original order and deletion during queued work passed.",
  );
}
void run();
