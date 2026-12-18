import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import {
  customerRendering,
  freeWorkerMode,
  renderCapCents,
} from "../lib/hosted-policy";

const vault = async () => mkdtemp(path.join(tmpdir(), "scenes-credits-"));
let dir: string;
test.before(async () => {
  dir = await vault();
  Object.assign(process.env, {
    REEL_DATA: dir,
    REEL_MODE: "local",
    REEL_STAGE: "local",
    NEXT_PUBLIC_ORIGIN: "http://127.0.0.1:3210",
  });
  delete process.env.VERCEL;
  delete process.env.TRIGGER_ENABLE_CUSTOMERS;
  delete process.env.TRIGGER_RENDER_CAP_CENTS;
});
test.after(async () => {
  await rm(dir, { recursive: true, force: true }).catch(() => {});
});

test("production defaults to customer rendering with billed AI off and a capped allowance", () => {
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: "production",
    REEL_MODE: "cloud",
    VERCEL_ENV: "production",
    ENABLE_AI: "1",
    ENABLE_PHOTO_MOTION: "1",
  };
  assert.equal(customerRendering(env), true);
  assert.equal(
    customerRendering({ ...env, TRIGGER_ENABLE_CUSTOMERS: "0" }),
    false,
  );
  assert.equal(freeWorkerMode(env), true);
  assert.equal(freeWorkerMode({ ...env, TRIGGER_FREE_MODE: "0" }), false);
  assert.equal(freeWorkerMode({ ...env, VERCEL_ENV: "preview" }), false);
  assert.equal(renderCapCents(env), 300);
  assert.equal(
    renderCapCents({ ...env, TRIGGER_RENDER_CAP_CENTS: "2000" }),
    300,
  );
  for (const invalid of ["NaN", "0", "-10", "2.5", ""]) {
    assert.equal(
      renderCapCents({ ...env, TRIGGER_RENDER_CAP_CENTS: invalid }),
      0,
    );
  }
});

test("regular guests can render but revoked rights, expired projects and unverified admin drafts stay isolated", async () => {
  const db = await import("../lib/db");
  const { project, schedule } = await import("../lib/projects");
  const { nextRemote, eligibleForCloud } =
    await import("../lib/worker-service");
  const { append } = await import("../lib/timeline");
  const guest = project();
  assert.equal(eligibleForCloud(guest), false);
  guest.rights = Date.now();
  guest.draft = append(guest.draft, "photo", "At the kitchen window.");
  const opening = schedule(guest, "opening");
  assert.equal(eligibleForCloud(guest), true);
  assert.equal(eligibleForCloud({ ...guest, expires: Date.now() - 1 }), false);
  assert.equal(eligibleForCloud({ ...guest, adminTest: true }), false);
  await db.set("project", guest.id, guest);
  assert.equal(await nextRemote(), guest.id);
  const buyer = project();
  buyer.rights = Date.now();
  buyer.jobs.push({ ...opening, kind: "final", created: Date.now() + 1 });
  await db.set("project", buyer.id, buyer);
  assert.equal(await nextRemote(), buyer.id);
});

test("concurrent holds are idempotent, proofs and exports retain capacity and expired holds recover", async (t) => {
  const db = await import("../lib/db");
  const { holdRender, availableRenders, releaseRender } =
    await import("../lib/hosted-budget");
  const now = Date.now();
  t.mock.timers.enable({ apis: ["Date"], now });
  await db.set("system", "hosted-render-v1", undefined);
  const duplicate = () => holdRender("guest", "opening", "cut");
  await Promise.all([duplicate(), duplicate(), duplicate()]);
  const batch = await Promise.allSettled(
    Array.from({ length: 9 }, (_, i) =>
      holdRender("guest-" + i, "opening", "cut"),
    ),
  );
  assert.equal(batch.filter((r) => r.status === "fulfilled").length, 6);
  await assert.rejects(holdRender("extra", "opening", "cut"), { status: 429 });
  await duplicate();
  await holdRender("family", "proof", "full");
  for (let i = 0; i < 3; i++) await holdRender("user-" + i, "proof", "full");
  await assert.rejects(holdRender("extra", "proof", "full"), { status: 429 });
  for (let i = 0; i < 4; i++) await holdRender("order-" + i, "final", "paid");
  await assert.rejects(holdRender("extra", "final", "cut"), { status: 429 });
  await releaseRender("order-0", "final", "paid");
  await holdRender("extra", "final", "cut");
  t.mock.timers.tick(61 * 60000);
  assert.ok(
    (await availableRenders())("new", { kind: "opening", hash: "cut" }),
  );
  t.mock.timers.tick(26 * 3600000);
  await duplicate();
});

test("each attempt consumes capacity and an interrupted render stays charged until it ages out", async (t) => {
  const db = await import("../lib/db");
  const { project, schedule } = await import("../lib/projects");
  const { holdRender, availableRenders, startRender, settleRender } =
    await import("../lib/hosted-budget");
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  await db.set("system", "hosted-render-v1", undefined);
  process.env.TRIGGER_RENDER_CAP_CENTS = "46";
  const p = project();
  const j = schedule(p, "opening");
  await holdRender(p.id, j.kind, j.hash);
  await startRender(p.id, j, "first");
  await assert.rejects(startRender(p.id, j, "second"), { status: 429 });
  t.mock.timers.tick(6000);
  await settleRender("first");
  await settleRender("first");
  await startRender(p.id, j, "second");
  t.mock.timers.tick(2 * db.day);
  assert.equal((await availableRenders())(p.id, j), false);
  t.mock.timers.tick(31 * db.day);
  assert.equal((await availableRenders())(p.id, j), true);
  delete process.env.TRIGGER_RENDER_CAP_CENTS;
});
