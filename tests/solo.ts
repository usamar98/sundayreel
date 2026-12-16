import { readFile, writeFile, mkdir } from "node:fs/promises";
import { request } from "@playwright/test";
import { append, requirements, type Asset } from "../lib/timeline";
import type { Studio } from "../lib/model";
import { lines } from "./fixture";
import { saturdayShots } from "./saturdays";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:3210";
async function run() {
  const context = () =>
    request.newContext({ baseURL: base, extraHTTPHeaders: { origin: base } });
  let c = await context();
  async function call<T = Studio>(
    name: string,
    data: object = {},
    ok = true,
  ): Promise<T> {
    const res = await c.post("/api/" + name, { data });
    if (ok && !res.ok())
      throw Error(
        name + " " + res.status() + " " + (await res.text()).slice(0, 160),
      );
    if (!ok) assert(!res.ok());
    return res.json();
  }
  let p = await call("state");
  assert(p.local);
  const narrated = process.argv.includes("--narrated");
  if (narrated)
    assert(
      p.narrator,
      "Install the local voice model before rendering Saturdays",
    );
  const shots = narrated
    ? saturdayShots
    : lines.map((line, i) => ({
        photo: String(i),
        line,
        hold: i ? 11 : 15,
        x: 50,
        y: 50,
      }));
  async function upload(n: string) {
    const bytes = await readFile("public/stills/" + n + ".webp");
    const { id } = await call<{ id: string }>("ticket", {
      rights: true,
      bytes: bytes.length,
    });
    assert.equal(
      (
        await c.put("/api/upload", { headers: { "X-Upload": id }, data: bytes })
      ).status(),
      200,
    );
    return call<Asset>("complete", { id });
  }
  const start = Date.now();
  const a = await upload(shots[0].photo);
  const draft = append(
    { ...p.draft, name: narrated ? "The Saturday Bus" : "Dad" },
    a.id,
    shots[0].line,
  );
  if (narrated) draft.captions = "file";
  draft.scenes[0].approved = true;
  p = await call("save", { draft, revision: p.revision });
  async function wait(kind: string) {
    for (let n = 0; n < 300; n++) {
      p = await call("state");
      const j = p.jobs.find((j) => j.kind === kind);
      if (j?.status === "failed") throw Error("Render failed");
      if (j?.status === "ready") return j;
      await new Promise((r) => setTimeout(r, 800));
    }
    throw Error("Timed out");
  }
  await call("preview");
  const opening = await wait("opening");
  assert((await c.get("/api/media?id=" + opening.output)).ok());
  console.log("Opening ready after", Date.now() - start, "ms");
  await call("played");
  p = await call("keep");
  let d = p.draft;
  for (let n = 1; n < shots.length; n++) {
    const a = await upload(shots[n].photo);
    d = append(d, a.id, shots[n].line);
    d.scenes[n].approved = true;
  }
  d.scenes.at(-1)!.chapter = "Dedication";
  if (narrated) {
    p = await call("save", { revision: p.revision, draft: d });
    for (const [i, scene] of d.scenes.entries()) {
      Object.assign(scene, {
        zoom: 1.01,
        x: shots[i].x,
        y: shots[i].y,
        hold: shots[i].hold,
      });
      if (!scene.line) continue;
      const speech = await call<{ id: string; seconds: number }>("ai", {
        operation: "narrate",
        id: scene.id,
        permission: true,
      });
      console.log("Recorded scene", i + 1, speech.seconds.toFixed(2), "s");
      assert(
        speech.seconds <= scene.hold,
        "Check narration length before rendering",
      );
      Object.assign(scene, { voice: speech.id, audioLength: speech.seconds });
    }
  }
  assert.deepEqual(requirements(d), []);
  p = await call("save", { revision: p.revision, draft: d });
  await call("preview", { full: true });
  await call("checkout", { hash: p.hash }, false);
  const { url } = await call<{ url: string }>("mail", {
    email: "solo-" + p.id + "@example.test",
  });
  const guest = c;
  c = await context();
  await call("verify", { secret: new URL(url).hash.slice(1) });
  assert.equal((await guest.get("/api/media?id=" + a.id)).status(), 404);
  await guest.dispose();
  const proof = await wait("proof");
  await call("reviewed", { id: proof.id });
  const { id: fail } = await call<{ id: string }>("checkout", { hash: p.hash });
  await call("pay", { id: fail, failed: true });
  p = await call("state");
  assert(!p.jobs.some((j) => j.kind === "final"));
  const { id } = await call<{ id: string }>("checkout", { hash: p.hash });
  await Promise.all([call("pay", { id }), call("pay", { id })]);
  await call("checkout", { hash: p.hash });
  const final = await wait("final");
  assert.equal(p.jobs.filter((j) => j.kind === "final").length, 1);
  const source = "/api/media?id=" + final.output;
  const download = await c.get(source + "&download=1");
  assert(download.ok());
  await mkdir("docs/qa", { recursive: true });
  const name = narrated ? ".private/the-saturday-bus" : ".private/fixture";
  await writeFile(name + ".mp4", await download.body());
  await writeFile(
    name + ".vtt",
    await (await c.get("/api/media?id=" + final.vtt)).body(),
  );
  const owner = c;
  const { key: scheduled } = await call<{ key: string }>("grant", {
    kind: "gift",
    id: final.id,
    message: "Tomorrow",
    release: Date.now() + 86400000,
  });
  await call("open", { key: scheduled }, false);
  const { key } = await call<{ key: string }>("grant", {
    kind: "gift",
    id: final.id,
    message: "Happy birthday!",
    pin: "4512",
    download: true,
  });
  c = await context();
  assert.equal((await c.get(source)).status(), 404);
  await call("open", { key, pin: "5432" }, false);
  await call("open", { key, pin: "4512" });
  assert(
    (
      await c.get(source + "&gift=1", { headers: { Range: "bytes=0-100" } })
    ).status() === 206,
  );
  assert.equal(
    (await c.get("/api/media?id=" + a.id + "&gift=1")).status(),
    404,
  );
  await call("watch", { scope: "gift" });
  const other = c;
  c = owner;
  await call("revoke", { kind: "gift" });
  assert.equal((await other.get(source + "&gift=1")).status(), 404);
  if (narrated) {
    await call("delete", { confirm: true });
    assert.equal((await c.get(source)).status(), 404);
    console.log(
      "Narrated purchase, gift and purge passed",
      Date.now() - start,
      "ms",
    );
    await c.dispose();
    await other.dispose();
    return;
  }
  const updated = structuredClone(p.draft);
  updated.scenes[1].line = "You taught me to pedal.";
  p = await call("save", { draft: updated, revision: p.revision });
  const revisedProof = await call<{ id: string }>("preview", { full: true });
  for (let n = 0; n < 80; n++) {
    p = await call("state");
    if (p.jobs.some((j) => j.id === revisedProof.id && j.status === "ready"))
      break;
    await new Promise((r) => setTimeout(r, 700));
  }
  await call("reviewed", { id: revisedProof.id });
  await call("checkout", { hash: p.hash });
  p = await call("state");
  assert.equal(p.orders.filter((o) => o.status === "paid").length, 1);
  assert.equal(p.jobs.filter((j) => j.kind === "final").length, 2);
  assert((await c.get(source, { headers: { Range: "bytes=0-20" } })).ok());
  await call("delete", { confirm: true });
  assert.equal((await c.get(source)).status(), 404);
  console.log("Solo purchase, gift and purge passed", Date.now() - start, "ms");
  await c.dispose();
  await other.dispose();
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
