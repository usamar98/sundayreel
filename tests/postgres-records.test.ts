import test from "node:test";
import assert from "node:assert/strict";
import { Duplex } from "node:stream";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { postgresRecords } from "../lib/postgres-records";
import {
  project,
  authorized,
  schedule,
  version,
  studio,
} from "../lib/projects";
import { append, draftSchema } from "../lib/timeline";
import { proposed } from "../lib/book";
import type { Session, Project } from "../lib/model";

// Run the same wire serializer as the cloud runtime. Direct PGlite queries
// alone miss postgres.js's parameter-type inference for JSONB.
function postgresClient(db: PGlite) {
  return postgres({
    prepare: false,
    max: 1,
    ssl: false,
    fetch_types: false,
    socket() {
      let started = false;
      return new Duplex({
        read() {},
        write(raw: Buffer, _, done) {
          if (!started) {
            started = true;
            // PGlite has already authenticated. AuthenticationOk + ReadyForQuery.
            this.push(Buffer.from("5200000008000000005a0000000549", "hex"));
            return done();
          }
          if (raw[0] === 88) {
            this.push(null);
            return done();
          }
          db.execProtocolRaw(raw).then((out) => {
            if (out.length) this.push(Buffer.from(out));
            done();
          }, done);
        },
      });
    },
  });
}

test("cloud records preserve Studio sessions, old drafts, job visibility and revision checks", async () => {
  const db = new PGlite();
  const sql = postgresClient(db);
  try {
    await db.exec(
      "create role anon; create role authenticated; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int); create table storage.objects(bucket_id text);",
    );
    await db.exec(
      await readFile(
        "supabase/migrations/20261216182530_private_records.sql",
        "utf8",
      ),
    );
    await db.exec("set role reel_backend");
    const store = postgresRecords(sql);
    const p = project();
    const s: Session = {
      pid: p.id,
      epoch: p.epoch,
      scope: "owner",
      until: p.expires,
    };
    const load = async <T>(kind: string, id: string): Promise<T> =>
      JSON.parse((await store.read(kind, id)).body);
    const type = async (kind: string, id: string) =>
      (
        await sql`select jsonb_typeof(body) as stored from reel.records where kind=${kind} and id=${id}`
      )[0].stored;

    // Reproduce the old app's double serialization including the cookie lookup.
    await sql`insert into reel.records(kind,id,body) values('session','old',${JSON.stringify(s)}::jsonb)`;
    assert.equal(await type("session", "old"), "string");
    assert.deepEqual(await load("session", "old"), s);
    assert.equal(await type("session", "old"), "string");
    assert.equal(await store.write("session", "new", JSON.stringify(s)), 1);
    assert.equal(await type("session", "new"), "object");
    const session = await load<Session>("session", "new");
    assert.equal(session.scope, "owner");
    assert.equal(await store.write("project", p.id, JSON.stringify(p)), 1);
    const draft = await load<Project>("project", session.pid);
    authorized(draft, session);
    draft.draft.name = "Mom";
    draft.draft.openingText = 'A "blue" plate — 早安';
    draft.revision++;
    assert.equal(
      await store.write("project", p.id, JSON.stringify(draft), 1),
      1,
    );
    assert.equal(await store.write("project", p.id, JSON.stringify(p), 1), 0);
    assert.equal(await store.write("project", p.id, JSON.stringify(p)), 0);
    assert.deepEqual(
      studio(await load<Project>("project", p.id)).draft,
      draft.draft,
    );
    assert.equal(await type("project", p.id), "object");
    assert.equal((await store.list("project", true)).length, 0);

    // An animation alone must wake the cloud worker. No output film is queued yet.
    await store.write(
      "project",
      "photo-only",
      JSON.stringify({ motions: [{ status: "running" }] }),
    );
    assert.deepEqual(
      (await store.list("project", true)).map((r) => r.id),
      ["photo-only"],
    );
    await store.write("project", "photo-only", undefined, 1);
    draft.draft = append(draft.draft, crypto.randomUUID(), "Our first Monday.");
    draft.draft.book = proposed(draft.draft);
    draft.draft = draftSchema.parse(draft.draft);
    const proof = schedule(draft, "proof");
    assert.equal(
      await store.write("project", p.id, JSON.stringify(draft), 2),
      1,
    );
    await sql`insert into reel.records(kind,id,body) values('project','legacy',${JSON.stringify(draft)}::jsonb)`;
    const jobs = await store.list("project", true);
    assert.deepEqual(jobs.map((j) => j.id).sort(), [p.id, "legacy"].sort());
    const legacy = await load<Project>("project", "legacy");
    assert.equal(legacy.jobs[0].status, "queued");
    assert.equal(
      await store.write("project", "legacy", JSON.stringify(legacy), 1),
      1,
    );
    assert.equal(await type("project", "legacy"), "object");
    const after = await load<Project>("project", p.id);
    assert.equal(version(after.draft), proof.hash);
    assert.equal(schedule(after, "proof").id, proof.id);
    assert.equal(await store.write("project", p.id, undefined, 2), 0);
    assert.equal(await store.write("project", p.id, undefined, 3), 1);
    assert.equal(await store.read("project", p.id), undefined);
    assert.equal((await store.list("project", false)).length, 1);

    for (const kind of [
      "grant",
      "account",
      "orderRef",
      "limit",
      "magic",
      "system",
      "event",
    ]) {
      const value = { pid: p.id, count: 1 };
      await store.write(kind, "key", JSON.stringify(value));
      assert.deepEqual(await load(kind, "key"), value);
    }
    await sql`insert into reel.records(kind,id,body) values('budget','day',${"20"}::jsonb)`;
    assert.equal(await load("budget", "day"), 20);
    await store.write(
      "budget",
      "day",
      JSON.stringify((await load<number>("budget", "day")) + 10),
      1,
    );
    assert.equal(await load("budget", "day"), 30);
    assert.equal(await type("budget", "day"), "number");
  } finally {
    await sql.end({ timeout: 1 });
    await db.close();
  }
});
