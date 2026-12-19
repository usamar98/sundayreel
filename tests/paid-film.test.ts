import assert from "node:assert/strict";
import test from "node:test";

// Production policy, no database or network. Use only synthetic credentials.
Object.assign(process.env, {
  REEL_MODE: "cloud", REEL_STAGE: "production", VERCEL_ENV: "production",
  NEXT_PUBLIC_ORIGIN: "https://www.scenesofus.com",
  TRIGGER_FREE_MODE: "1", ENABLE_PAID_FAL: "1", FAL_KEY: "stub",
  ENABLE_PHOTO_MOTION: "1", NARRATOR_LICENSED: "1", DAILY_CAP_CENTS: "500",
  ENABLE_AI: "1", ENABLE_COLORIZATION: "1", ENABLE_ADMIN_TEST_MODE: "1",
  ADMIN_TEST_EMAIL: "admin@scenesofus.com", ENABLE_LIVE: "1",
  STRIPE_SECRET_KEY: "sk_live_fixture",
});

test("paid media stays independent of the free rendering allowance and closed to unpaid drafts", async t => {
  const { project, studio, newOrder, settle, reviewLimit } = await import("../lib/projects");
  const { paidFal, filmAccess, motionOptions, narrationEnabled } = await import("../lib/film-ai");
  const { motionAction } = await import("../lib/motion");
  const { generate } = await import("../lib/ai");
  const { runFal } = await import("../lib/fal");
  const { freeWorkerMode } = await import("../lib/hosted-policy");
  const outbound = t.mock.method(globalThis, "fetch", async () => { throw Error("no paid calls") });
  assert.equal(freeWorkerMode(), true);
  assert.equal(paidFal(), true);
  for (const patch of [{ ENABLE_PAID_FAL: "" }, { VERCEL_ENV: "preview" }, { FAL_KEY: "  " },
    { DAILY_CAP_CENTS: "0" }, { DAILY_CAP_CENTS: "Infinity" }]) {
    assert.equal(paidFal({ ...process.env, ...patch }), false);
  }
  assert.equal(narrationEnabled({ ...process.env, NARRATOR_LICENSED: "0" }), false);
  assert.deepEqual(motionOptions({ ...process.env, DAILY_CAP_CENTS: "25" }), ["minimax"]);
  const p = project();
  const freeLimit = reviewLimit(p);
  p.rights = Date.now();
  p.kept = true;
  p.email = "buyer@example.test";
  const s = { scope: "owner" as const, epoch: 0, pid: p.id, until: p.expires };
  const gate = () => {
    const state = studio(p);
    assert.equal(filmAccess(p), false);
    assert.equal(state.ai, false);
    assert.equal(state.colorization, false);
    assert.equal(state.narrator, false);
    assert.equal(state.motionEnabled, false);
  };
  gate();
  assert.equal(studio(p).offerFilmAI, true);
  await assert.rejects(motionAction(p, s, { operation: "animate", model: "muse", permission: true }));
  await assert.rejects(generate(p, s, { operation: "narrate", permission: true }));
  await assert.rejects(runFal("story", {}));
  const order = newOrder(p);
  order.finishWithAI = true;
  order.session = "cs_live_example";
  gate();
  assert.equal(reviewLimit(p), freeLimit);
  assert.equal(settle(p, order.id, "paid", order.amount, order.currency!, "pi_example"), true);
  assert.equal(reviewLimit(p), freeLimit + 4);
  assert.equal(settle(p, order.id, "paid", order.amount, order.currency!, "pi_example"), false);
  assert.equal(p.jobs.length, 0);
  assert.deepEqual(studio(p).motionModels, ["minimax", "muse"]);
  assert.equal(studio(p).filmVoice, true);
  assert.equal(studio(p).ai, false);
  assert.equal(filmAccess({ ...p, demo: true }), false);
  order.session = "cs_test_example";
  gate();
  order.session = "cs_live_example";
  settle(p, order.id, "refunded", order.amount, order.currency!);
  assert.equal(reviewLimit(p), freeLimit);
  gate();
  p.adminTest = true;
  p.user = "test-owner";
  p.email = process.env.ADMIN_TEST_EMAIL;
  gate();
  assert.equal(studio(p).adminAIAvailable, true);
  p.adminAI = true;
  assert.equal(studio(p).motionEnabled, true);
  assert.equal(studio(p).filmVoice, true);
  p.email = "other@example.test";
  gate();
  assert.equal(outbound.mock.callCount(), 0);
});
