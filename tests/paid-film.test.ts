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
  const { paidFal, filmAccess, motionOptions, narrationEnabled, directorEnabled } = await import("../lib/film-ai");
  const { motionAction } = await import("../lib/motion");
  const { generate } = await import("../lib/ai");
  const { runFal } = await import("../lib/fal");
  const { freeWorkerMode } = await import("../lib/hosted-policy");
  const outbound = t.mock.method(globalThis, "fetch", async () => { throw Error("no paid calls") });
  assert.equal(freeWorkerMode(), true);
  assert.equal(paidFal(), true);
  assert.equal(directorEnabled(), false);
  process.env.ENABLE_FAL_DIRECTOR = "1";
  assert.equal(directorEnabled(90), false);
  process.env.DAILY_CAP_CENTS = "250";
  assert.equal(directorEnabled(30), true);
  assert.equal(directorEnabled(60), false);
  process.env.DAILY_CAP_CENTS = "400";
  assert.equal(directorEnabled(60), true);
  process.env.DAILY_CAP_CENTS = "700";
  assert.equal(directorEnabled(90), true);
  assert.equal(directorEnabled(120), true);
  assert.equal(directorEnabled(180), false);
  process.env.DAILY_CAP_CENTS = "1500";
  assert.equal(directorEnabled(180), true);
  assert.equal(directorEnabled(240), false);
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
    assert.equal(state.director, false);
  };
  gate();
  assert.equal(studio(p).offerFilmAI, true);
  assert.equal(studio(p).offerDirector, true);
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
  assert.equal(studio(p).director, true);
  assert.equal(studio({ ...p, demo: true }).director, false);
  order.finishWithAI = false;
  assert.equal(studio(p).director, false);
  order.finishWithAI = true;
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
  assert.equal(studio(p).director, true);
  assert.equal(studio(p).motionEnabled, true);
  assert.equal(studio(p).filmVoice, true);
  p.email = "other@example.test";
  gate();
  assert.equal(outbound.mock.callCount(), 0);
});

test("Director signaling accepts only a single pinned target and a bounded WebRTC offer", async t => {
  const { bridgeRequest, bridgeInput } = await import("../lib/director-bridge");
  const offer = {path:"session",sdp:"v=0\r\no=fixture"} as const;
  assert.equal(bridgeInput.safeParse({...offer, url:"https://example.com"}).success, false);
  assert.equal(bridgeInput.safeParse({...offer, sdp:"v=0"+"a".repeat(38000)}).success, false);
  const outbound=t.mock.method(globalThis,"fetch",async (url:string,options:RequestInit)=>{
    assert.equal(url,"https://wma.fal.run/session");
    assert.equal(options.redirect,"error");
    assert.deepEqual(JSON.parse(String(options.body)),{app_id:"minimax/h3-max/reference-director",type:"offer",sdp:offer.sdp});
    return Response.json({session_id:"test",type:"answer",sdp:"v=0",opaque:"private"});
  });
  assert.deepEqual(await bridgeRequest(bridgeInput.parse(offer)),{session_id:"test",type:"answer",sdp:"v=0"});
  assert.equal(outbound.mock.callCount(),1);
});
