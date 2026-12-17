import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import {
  append,
  empty,
  estimate,
  fitPace,
  requirements,
  validate,
  safeSuggestion,
  conflict,
  timeline,
  type Asset,
} from "../lib/timeline";
import {
  enabled,
  catalogVersion,
  main,
  offers,
  price,
  sampleLines,
  occasions,
  type Tier,
} from "../lib/catalog";
import {
  allowedFile,
  authorized,
  newOrder,
  project,
  settle,
  version,
  schedule,
} from "../lib/projects";
import { robotsFor, routes } from "../lib/search";
import type { Session } from "../lib/model";
import { day } from "../lib/db";
function example(tier: Tier = "family") {
  let d = empty();
  d.name = "Dad";
  d.tier = tier;
  for (let i = 0; i < offers[tier].min; i++)
    d = append(d, "photo-" + i, sampleLines[i % 3]);
  d.scenes.forEach((s, i) => {
    s.approved = true;
    if (i === d.scenes.length - 1) s.chapter = "Dedication";
    if (i > 0) s.hold = tier === "short" ? 10 : tier === "extended" ? 13 : 11;
  });
  const paced = fitPace(d, offers[tier]) ?? d;
  for (const s of paced.scenes) s.approved = true;
  return paced;
}
test("all occasion/edition combinations respect prices, runtime, voice limits and visibility", () => {
  for (const key of Object.keys(offers) as Tier[]) {
    for (const occasion of Object.keys(
      occasions,
    ) as (keyof typeof occasions)[]) {
      const d = example(key);
      d.occasion = occasion;
      assert.deepEqual(requirements(d, [key]), []);
      assert.equal(price(key), "$" + offers[key].dollars);
      assert.equal(!!requirements(d).length, !enabled.includes(key));
      const p = project();
      p.draft = d;
      assert.equal(newOrder(p).amount, offers[key].dollars * 100);
      d.scenes.forEach((s) => (s.voice = "note"));
      assert(requirements(d, [key]).some((n) => n.includes("voice")));
      d.scenes.splice(1, 1);
      assert(requirements(d, [key]).some((n) => n.includes("photos")));
    }
  }
  assert.equal(routes["/pricing"].description.includes(price()), true);
  assert.equal(main.dollars, catalogVersion === "cinema" ? 39 : 69);
});
test("source membership, verbatim quote, date conflict, locked crop and audio survive editing", () => {
  const d = example(),
    first = d.scenes[0];
  first.zoom = 1.4;
  first.locked = true;
  first.voice = "note";
  first.trim = 1;
  first.audioLength = 5;
  const assets: Asset[] = d.scenes.map((s) => ({
    id: s.photo,
    kind: "photo",
    seconds: 0,
    format: "image/jpeg",
  }));
  assets.push({ id: "note", kind: "audio", seconds: 7, format: "audio/wav" });
  assert(validate(d, assets));
  const src = d.sources[2];
  assert.equal(
    safeSuggestion(src, { source: src.id, line: "tell me" }),
    sampleLines[2],
  );
  assert.equal(
    safeSuggestion(src, { source: "unrelated", line: "I love you." }),
    src.text,
  );
  const copy = structuredClone(d);
  copy.scenes[1].line = "In 1997";
  copy.scenes[2].date = "1998-02-09";
  assert(validate(copy, assets, d));
  assert.deepEqual(
    first,
    timeline(copy).map(({ id }, i) =>
      copy.scenes.find((x) => x.id === id && i === 0),
    )[0],
  );
  assert(conflict(copy).length);
  assert(requirements(copy).some((n) => n.includes("years")));
  assert.equal(version(copy, true), version(d, true));
  copy.scenes[0].zoom = 2;
  assert(!validate(copy, assets, d));
  copy.scenes[0].zoom = 1.4;
  copy.scenes[2].source = "other";
  assert(!validate(copy, assets, d));
});
test("runtime uses overlapping speech once and separate clips once", () => {
  assert.equal(estimate(0, 15, 15, [], []), 0);
  assert.equal(estimate(12, 15, 15, [12, 12], [18]), 120);
  assert.equal(estimate(3, 15, 8, [3], [9]), 38);
  const d = example();
  d.scenes.slice(1).forEach((s) => (s.hold = 6));
  d.scenes.at(-1)!.hold = 11;
  d.scenes[2].voice = "m";
  d.scenes[2].audioLength = 12.25;
  assert.equal(estimate(8, 15, 11, [12.25], []), timeline(d).at(-1)!.end);
});
test("only one paid job, failed payment no export, retries and refund revoke access", () => {
  const p = project();
  p.draft = example();
  const o = newOrder(p);
  const amount = main.dollars * 100;
  settle(p, o.id, "failed", amount, "usd");
  assert.equal(p.jobs.length, 0);
  assert.throws(() => settle(p, o.id, "paid", amount - 1, "usd"));
  assert.throws(() => settle(p, o.id, "paid", amount, "eur"));
  assert(settle(p, o.id, "paid", amount, "usd"));
  assert(!settle(p, o.id, "paid", amount, "usd"));
  const j = p.jobs[0];
  j.status = "failed";
  assert.equal(schedule(p, "final", o.approval, o.id).id, j.id);
  assert.equal(p.jobs.length, 1);
  j.status = "ready";
  j.output = "film";
  const session: Session = {
    pid: p.id,
    scope: "gift",
    epoch: 0,
    grant: "grant",
    until: Date.now() + day,
  };
  p.grants.push({
    hash: "grant",
    kind: "gift",
    job: j.id,
    expires: Date.now() + day,
    release: Date.now() + day / 2,
    download: false,
    message: "hello",
  });
  assert.throws(() => authorized(p, session));
  p.grants[0].release = 0;
  assert.equal(allowedFile(p, session, "film", false), "video/mp4");
  assert.throws(() => allowedFile(p, session, "film", true));
  assert.throws(() => authorized(p, { ...session, pid: "stranger" }));
  p.grants[0].expires = 1;
  assert.throws(() => authorized(p, session));
  settle(p, o.id, "refunded", amount, "usd");
  assert.throws(() => authorized(p, session));
  assert(!settle(p, o.id, "paid", amount, "usd"));
});
test("separate staging and crawler choices", () => {
  assert.equal(robotsFor(false, false)[0].disallow, "/");
  assert.equal(robotsFor(true, false)[1].disallow, "/");
  assert.equal(robotsFor(true, true)[1].allow, "/");
  assert.deepEqual(Object.keys(routes).length, 9);
});
test("migration and RLS run against embedded Postgres and mock Supabase roles", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon; create role authenticated; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int); create table storage.objects(bucket_id text);alter table storage.objects enable row level security;",
    );
    for (const file of await readdir("supabase/migrations"))
      await db.exec(await readFile("supabase/migrations/" + file, "utf8"));
    await db.exec(
      "set role reel_backend;insert into reel.records(kind,id,body) values('project','p','{}');",
    );
    assert.equal((await db.query("select * from reel.records")).rows.length, 1);
    await db.exec("reset role;set role authenticated;");
    await assert.rejects(db.query("select * from reel.records"));
    await db.exec("reset role;set role anon;");
    await assert.rejects(db.query("select * from reel.records"));
  } finally {
    await db.close();
  }
});
