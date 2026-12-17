import assert from "node:assert/strict";
import test from "node:test";
import type { Project, Session } from "../lib/model";
import { activeTerms, enabled, offers, quote } from "../lib/pricing";
import {
  claimConversions,
  eligible,
  saveConsent,
} from "../lib/measurement-server";
import {
  authorized,
  entitledOrder,
  newOrder,
  project,
  scope,
  settle,
  studio,
} from "../lib/projects";
import {
  requireTestOwner,
  testAccount,
  testMailbox,
  providersAllowed,
} from "../lib/admin-test";
import { cloud, digest, local } from "../lib/db";

const email = cloud ? "tester@scenesofus.com" : "tester@example.test";
function fixture() {
  process.env.REEL_STAGE = "local";
  process.env.ADMIN_TEST_EMAIL = email;
  process.env.ENABLE_ADMIN_TEST_MODE = "1";
  const p: Project = { ...project(), email, user: "owner-id", adminTest: true };
  const s: Session = {
    pid: p.id,
    epoch: p.epoch,
    scope: "owner",
    until: Date.now() + 45000,
    verifiedAdmin: p.user,
  };
  return { p, s };
}

test("admin mode fails closed on disabled, malformed or unsafe mailbox settings", () => {
  const { p, s } = fixture();
  process.env.ENABLE_ADMIN_TEST_MODE = "0";
  assert.equal(testMailbox(), undefined);
  assert.throws(() => authorized(p, s));
  process.env.ENABLE_ADMIN_TEST_MODE = "1";
  for (const invalid of [
    "",
    "*",
    "a@x.org,b@y.org",
    "invalid",
    local ? "real@scenesofus.com" : "admin@example.test",
  ]) {
    process.env.ADMIN_TEST_EMAIL = invalid;
    assert.equal(testMailbox(), undefined);
  }
  process.env.ADMIN_TEST_EMAIL = " " + email.toUpperCase() + " ";
  assert.equal(testMailbox(), email);
  assert.notEqual(testAccount(email, p.user!), digest(email));
  authorized(p, s);
  process.env.ADMIN_TEST_EMAIL = "different@" + email.split("@")[1];
  assert.throws(() => authorized(p, s));
});

test("test exports require an active verified owner bound to that private test project", () => {
  const { p, s } = fixture();
  for (const fields of [
    { verifiedAdmin: undefined },
    { verifiedAdmin: "other" },
    { epoch: 4 },
    { pid: "other" },
    { until: 0 },
    { scope: "invite" as const },
    { scope: "gift" as const },
  ])
    assert.throws(() => newOrder(p, { ...s, ...fields }));
  assert.throws(() => newOrder(p));
  assert.throws(() => requireTestOwner({ ...p, expires: 0 }, s));
  assert.equal(p.orders.length, 0);
  assert.equal(p.jobs.length, 0);
  const ordinary = { ...p, adminTest: undefined };
  assert.throws(() => newOrder(ordinary, s));
  assert.throws(() => authorized(ordinary, s));
  const normal = newOrder(ordinary);
  assert.equal(normal.status, "pending");
  assert.equal(normal.amount, quote(p.draft).amount);
  assert.throws(() =>
    settle(ordinary, normal.id, "test", normal.amount, normal.currency!),
  );
  assert.equal(entitledOrder(ordinary), undefined);
});

test("paid provider controls are opt-in for each admin project", () => {
  const { p } = fixture();
  const disabled = studio(p);
  assert.equal(disabled.adminAI, false);
  assert.equal(disabled.ai, false);
  assert.equal(disabled.motionEnabled, false);
  assert.equal(disabled.colorization, false);
  const normal = studio({ ...p, adminTest: undefined });
  const optedIn = studio({ ...p, adminAI: true });
  assert.equal(normal.adminAIAvailable, undefined);
  assert.equal(disabled.adminAIAvailable, normal.ai);
  for (const control of [
    "ai",
    "narrator",
    "motionEnabled",
    "colorization",
  ] as const)
    assert.equal(optedIn[control], normal[control]);
});

test("test editions render once with the selected benefits and no sale or conversion", () => {
  for (const tier of enabled) {
    const { p, s } = fixture();
    p.draft.tier = tier;
    saveConsent(p, {
      consent: true,
      campaign: "",
      journey: "visitor",
      attribution: undefined,
    });
    assert.equal(p.consent, false);
    assert.equal(scope(p), "test");
    assert.equal(providersAllowed(p), false);
    assert.equal(providersAllowed({ ...p, adminAI: true }), true);
    p.consent = true;
    p.journey = "visitor";
    const o = newOrder(p, s);
    assert.equal(o.status, "test");
    assert.equal(o.amount, 0);
    assert.equal(o.paid, undefined);
    assert.equal(o.measured, false);
    assert.equal(o.session, undefined);
    assert.equal(entitledOrder(p), o);
    assert.deepEqual(activeTerms(p), offers[tier]);
    assert.equal(p.jobs[0].kind, "final");
    assert.equal(p.jobs[0].order, o.id);
    assert.throws(() => newOrder(p, s));
    assert.throws(() => settle(p, o.id, "paid", 0, "usd"));
    assert.equal(p.jobs.length, 1);
    assert.equal(
      eligible(p, { ...o, status: "paid", measured: true, paid: Date.now() }),
      false,
    );
    assert.deepEqual(claimConversions(p, p.journey), []);
  }
});
