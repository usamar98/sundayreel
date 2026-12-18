import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

test("hosted renderer accepts only the linked production task and unexpired tokens", async () => {
  const { verifyWorker } = await import("../lib/worker-auth");
  const { workerIdentity: id } = await import("../lib/worker-identity");
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const claims = {
    org_id: id.subject.split(":")[1],
    project_ref: id.subject.split(":")[3],
    task_id: id.render,
    run_id: "run_abc",
    environment_type: "PRODUCTION",
    iss: id.issuer,
    sub: id.subject,
    aud: id.audience,
  };
  async function verify(overrides = {}, expired = false) {
    const bearer = await new SignJWT({ ...claims, ...overrides })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuedAt()
      .setJti("test")
      .setExpirationTime(expired ? 1 : "5m")
      .sign(privateKey);
    return verifyWorker(
      new Request(id.audience, {
        headers: { Authorization: "Bearer " + bearer },
      }),
      id,
      async () => publicKey,
    );
  }
  assert.equal((await verify()).task, id.render);
  assert.equal((await verify({ task_id: id.poll })).task, id.poll);
  for (const key of [
    "task_id",
    "environment_type",
    "iss",
    "aud",
    "sub",
    "project_ref",
    "org_id",
  ])
    await assert.rejects(verify({ [key]: "other" }));
  await assert.rejects(verify({}, true));
  await assert.rejects(verifyWorker(new Request(id.audience)));
});

test("hosted queue isolates admin media, renews leases and rejects stale, duplicate and cancelled commits", async () => {
  // This file runs in its own Node test process. Set the vault before loading
  // any database module, including via verifyWorker.
  const db = await import("../lib/db");
  const { project, schedule, studio, update } = await import("../lib/projects");
  const { append } = await import("../lib/timeline");
  const { cutFor, advance, claimNext, finish, failRender } =
    await import("../lib/render-jobs");
  const { eligibleForCloud, nextRemote } =
    await import("../lib/worker-service");
  const { workerRequest } = await import("../lib/hosted-render");
  const { workerIdentity } = await import("../lib/worker-identity");
  const { DatabaseSync } = await import("node:sqlite");
  assert.equal(db.local, true);
  assert.equal(db.root, vault);
  const p = project();
  p.rights = Date.now();
  p.draft = append(p.draft, "image", "An approved line.");
  p.draft.name = "Recipient";
  p.draft.sources[0].text = "Not for the encoder";
  p.assets = [
    {
      id: "image",
      format: "image/jpeg",
      kind: "photo",
      seconds: 0,
      original: "source-only",
    },
  ];
  const j = schedule(p, "opening");
  assert.equal(eligibleForCloud(p), false);
  p.adminTest = true;
  p.email = "tester@example.test";
  p.user = "owner";
  assert.equal(eligibleForCloud(p), true);
  assert.equal(eligibleForCloud({ ...p, email: "wrong@example.test" }), false);
  const cut = cutFor(p, j);
  assert.equal(cut.height, 360);
  assert.equal(cut.draft.scenes[0].line, "An approved line.");
  assert.doesNotMatch(
    JSON.stringify(cut),
    /Not for the encoder|source-only|@example|owner/,
  );
  assert.throws(() =>
    cutFor({ ...p, assets: [{ ...p.assets[0], guest: true }] }, j),
  );
  await db.set("project", p.id, p);
  assert.equal(await nextRemote(), p.id);
  const poll = { task: workerIdentity.poll, run: "poll" };
  await assert.rejects(workerRequest(poll, { operation: "claim" }));
  const attempts = await Promise.all([claimNext(p.id), claimNext(p.id)]);
  const active = attempts.find(Boolean)!;
  assert.equal(attempts.filter(Boolean).length, 1);
  assert.ok(!JSON.stringify(studio(active.p)).includes(active.key));
  assert.equal(await nextRemote(), undefined);
  await assert.rejects(advance(p.id, active.key, 5));
  await update(p.id, (v) => {
    v.jobs[0].lease = 1;
  });
  await assert.rejects(advance(p.id, active.key, 0));
  const retry = (await claimNext(p.id))!;
  await assert.rejects(advance(p.id, active.key, 1));
  await failRender(p.id, retry.key);
  const last = (await claimNext(p.id))!;
  await db.set("render-lease", last.key, {
    pid: p.id,
    until: Date.now() + 60000,
    run: "owner",
  });
  const progress = { operation: "progress", key: last.key, done: 1 };
  await assert.rejects(
    workerRequest({ task: workerIdentity.render, run: "wrong" }, progress),
  );
  await workerRequest({ task: workerIdentity.render, run: "owner" }, progress);
  const output = { output: "movie", vtt: "captions" };
  await finish(p.id, last.key, output, 5012);
  await assert.rejects(finish(p.id, last.key, output, 5012));
  assert.equal(await nextRemote(), undefined);
  await update(p.id, (v) => {
    v.jobs[0].status = "queued";
    v.jobs[0].attempts = 0;
  });
  const cancelled = (await claimNext(p.id))!;
  await update(p.id, (v) => {
    v.jobs[0].status = "cancelled";
  });
  await assert.rejects(finish(p.id, cancelled.key, output, 5012));
  const view = new DatabaseSync(path.join(vault, "reel.sqlite"), {
    readOnly: true,
  });
  assert.equal(
    view.prepare("select count(*) as n from records where kind='ledger'").get()
      ?.n,
    0,
  );
  view.close();
});

let vault: string;
test.before(async () => {
  vault = await mkdtemp(path.join(tmpdir(), "scenes-queue-"));
  Object.assign(process.env, {
    REEL_MODE: "local",
    REEL_STAGE: "local",
    REEL_DATA: vault,
    NEXT_PUBLIC_ORIGIN: "http://127.0.0.1:3210",
    ENABLE_ADMIN_TEST_MODE: "1",
    ADMIN_TEST_EMAIL: "tester@example.test",
    TRIGGER_ENABLE_CUSTOMERS: "0",
  });
  delete process.env.VERCEL;
});
test.after(async () => {
  // The SQLite connection stays open for this test process on Windows.
  await rm(vault, { recursive: true, force: true }).catch(() => {});
});
