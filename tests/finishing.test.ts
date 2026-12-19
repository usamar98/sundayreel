import assert from "node:assert/strict";
import test from "node:test";
import type { Project, Session } from "../lib/model";

Object.assign(process.env, {
  REEL_MODE: "local", REEL_STAGE: "local",
  NEXT_PUBLIC_ORIGIN: "http://127.0.0.1:3210",
  REEL_DATA: "tmp/finishing-" + process.pid,
  TRIGGER_RENDER_CAP_CENTS: "19",
});
delete process.env.VERCEL;

async function buyer() {
  const { project, newOrder, settle, schedule } = await import("../lib/projects");
  const { set } = await import("../lib/db");
  const { append, fitPace } = await import("../lib/timeline");
  const { offers } = await import("../lib/pricing");
  const p = project();
  p.email = "buyer@example.test";
  p.rights = Date.now();
  p.kept = true;
  p.draft.name = "Ellie";
  p.draft.tier = "short";
  for (let i = 0; i < 5; i++) {
    const id = "paid-photo-" + i;
    p.draft = append(p.draft, id, "Our morning " + i);
    p.assets.push({ kind: "photo", id, format: "image/jpeg", seconds: 0 });
  }
  p.draft = fitPace(p.draft, offers.short)!;
  p.draft.scenes.at(-1)!.chapter = "Dedication";
  p.draft.scenes.forEach(s => s.approved = true);
  const proof = schedule(p, "proof");
  proof.status = "ready";
  proof.reviewedAt = Date.now();
  const o = newOrder(p);
  o.finishWithAI = true;
  settle(p, o.id, "paid", o.amount, o.currency!);
  assert.equal(p.jobs.length, 1);
  await set("project", p.id, p);
  await set("system", "worker", { at: Date.now() });
  const s: Session = { scope: "owner", epoch: p.epoch, pid: p.id, until: p.expires };
  return { p, s };
}

test("approved original remains exportable, even after edits, with idempotent owner-only delivery", async () => {
  const { p, s } = await buyer();
  const { exportOriginal } = await import("../lib/commerce");
  const { update } = await import("../lib/projects");
  const { get } = await import("../lib/db");
  await update(p.id, v => { v.draft.scenes[0].line = "Not yet approved"; });
  await assert.rejects(exportOriginal({ ...s, scope: "invite" }));
  await assert.rejects(exportOriginal({ ...s, epoch: 99 }));
  const a = await exportOriginal(s);
  assert.deepEqual(await exportOriginal(s), a);
  const saved = (await get<Project>("project", p.id))!;
  assert.equal(saved.jobs.length, 2);
  assert.equal(saved.jobs[1].snapshot.scenes[0].line, "Our morning 0");
  assert.equal(saved.jobs[1].order, p.orders[0].id);
  await update(p.id, v => { v.orders[0].status = "refunded"; });
  await assert.rejects(exportOriginal(s));
});

test("AI edit needs a fresh proof and becomes the first export with one order", async () => {
  const { p, s } = await buyer();
  const { checkout, exportOriginal } = await import("../lib/commerce");
  const { update, schedule, version } = await import("../lib/projects");
  const { get } = await import("../lib/db");
  const hash = await update(p.id, v => {
    v.draft.scenes[0].clip = "approved-clip";
    return version(v.draft);
  });
  await assert.rejects(checkout(s, hash), /Watch the final preview/);
  await update(p.id, v => {
    const proof = schedule(v, "proof");
    proof.status = "ready";
    proof.reviewedAt = Date.now();
  });
  await Promise.all([checkout(s, hash), checkout(s, hash)]);
  await assert.rejects(exportOriginal(s));
  const saved = (await get<Project>("project", p.id))!;
  assert.equal(saved.orders.length, 1);
  assert.equal(saved.jobs.filter(j => j.kind === "final").length, 1);
  assert.equal(saved.jobs.at(-1)!.snapshot.scenes[0].clip, "approved-clip");
});

test("finishing transfers the first export reservation at the budget boundary", async () => {
  const { holdRender, availableRenders } = await import("../lib/hosted-budget");
  await holdRender("film", "final", "original");
  await assert.rejects(holdRender("film", "final", "new"));
  await holdRender("film", "final", "new", "original");
  const fits = await availableRenders();
  assert.equal(fits("film", { kind: "final", hash: "new" }), true);
  assert.equal(fits("film", { kind: "final", hash: "original" }), false);
});
