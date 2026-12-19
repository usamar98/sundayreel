import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { z } from "zod";
import type { Project, Session } from "../lib/model";

// One isolated SQLite vault per test run. Outbound requests are intercepted
// before resolving any credentials, and only synthetic test media is processed.
process.env.REEL_MODE = "local";
process.env.NEXT_PUBLIC_ORIGIN = "http://127.0.0.1:3210";
process.env.REEL_DATA = "tmp/motion-test-" + process.pid;
process.env.FAL_KEY = "local-placeholder";
process.env.MOTION_RESERVE_CENTS = "25";
process.env.DAILY_CAP_CENTS = "100";
process.env.ENABLE_AI = "0";

test("fal text, vision, Scribe, voice and colorization contracts and private file handling", async (t) => {
  const { falText, falVoice, falTranscript, falMedia, exactJson, runFal } =
    await import("../lib/fal");
  const calls: {
    url: string;
    headers: Headers;
    body: Record<string, unknown>;
  }[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string | URL, opts: RequestInit) => {
      const dest = String(url);
      calls.push({
        url: dest,
        headers: new Headers(opts.headers),
        body: JSON.parse(String(opts.body || "{}")),
      });
      assert.equal(opts.redirect, "error");
      if (dest.includes("openrouter/"))
        return Response.json({
          output: '{"question":2}',
          usage: { total_tokens: 100, cost: 0.001 },
        });
      if (dest.includes("/scribe-v2"))
        return Response.json({ text: "Hallo Oma." });
      if (dest.includes("/tts/"))
        return Response.json({
          audio: { url: "https://v3.fal.media/files/clip.mp3" },
        });
      if (dest.includes("/colorize"))
        return Response.json({
          image: { url: "https://v3b.fal.media/files/color.png" },
        });
      if (dest.includes("/storage/auth/token"))
        return Response.json({ token: "test-token" });
      if (dest.startsWith("https://v3")) return new Response("bytes");
      throw Error("unexpected network request");
    },
  );
  const r = await falText("Select", "answer", 30);
  assert.equal(
    exactJson(r.output, z.object({ question: z.number() })).question,
    2,
  );
  assert.throws(() => exactJson("not-json", z.object({})));
  assert.equal(r.usage?.total_tokens, 100);
  await falText("Read", "note", 120, "data:image/jpeg;base64,dGVzdA==");
  assert.deepEqual(calls[1].body.image_urls, [
    "data:image/jpeg;base64,dGVzdA==",
  ]);
  assert.equal(
    await falTranscript("data:audio/mpeg;base64,dGVzdA==", "de"),
    "Hallo Oma.",
  );
  assert.equal(calls[2].body.language_code, "deu");
  assert.equal((await falVoice("Oma", "de")).toString(), "bytes");
  assert.equal(calls[3].url, "https://fal.run/fal-ai/elevenlabs/tts/eleven-v3");
  assert.equal(calls[3].body.output_format, "mp3_44100_128");
  assert.equal(calls[3].body.stability, 0.5);
  assert.equal(calls[3].body.enable_safety_checker, true);
  assert.equal("speed" in calls[3].body, false);
  assert.equal(calls[3].body.language_code, "de");
  assert.equal(calls[4].headers.has("authorization"), false);
  const image = await runFal("colorize", {
    image_url: "test",
    color: "contemporary color",
  });
  await falMedia(image, "image", 90);
  assert.equal(calls.at(-1)!.headers.get("authorization"), "Bearer test-token");
  for (const call of calls.filter((c) =>
    c.url.startsWith("https://fal.run/"),
  )) {
    assert.equal(call.headers.get("authorization"), "Key local-placeholder");
    assert.equal(call.headers.get("X-Fal-Store-IO"), "0");
    assert.equal(
      JSON.parse(call.headers.get("X-Fal-Object-Lifecycle-Preference")!)
        .initial_acl.default,
      "forbid",
    );
  }
  const n = calls.length;
  for (const url of [
    "https://malicious.test/file",
    "https://fal.media.evil.com/path",
    "file:///x",
    "http://v3.fal.media/file",
  ])
    await assert.rejects(falMedia({ image: { url } }, "image", 10));
  assert.equal(calls.length, n);
  await assert.rejects(falMedia(image, "image", 2));
});

for (const model of ["minimax", "muse"] as const)
test(model + " queues once, requires approval, plays in the render and is purged", async (t) => {
  const { motionAction } = await import("../lib/motion");
  const { project, studio, update, version, purge } =
    await import("../lib/projects");
  const { processMotion } = await import("../worker/motion");
  const { append, validate } = await import("../lib/timeline");
  const { set, get, list, token, root } = await import("../lib/db");
  const { put, load } = await import("../lib/store");
  const { render } = await import("../worker/render");
  const { default: sharp } = await import("sharp");
  const p = project();
  p.email = "fixture@example.test";
  p.kept = true;
  p.rights = Date.now();
  const photo = token();
  const original = await sharp("public/stills/1.webp").jpeg().toBuffer();
  await put(photo, original, "image/jpeg");
  p.assets.push({ kind: "photo", id: photo, seconds: 0, format: "image/jpeg" });
  p.draft = append(p.draft, photo, "We rode up the hill.");
  const scene = p.draft.scenes[0];
  const owner: Session = {
    scope: "owner",
    epoch: p.epoch,
    pid: p.id,
    until: p.expires,
  };
  await set("project", p.id, p);
  await set("system", "worker", { motion: true, at: Date.now() });
  const order = {
    operation: "animate",
    model,
    permission: true,
    photo,
    scene: scene.id,
  };
  await assert.rejects(motionAction(p, owner, order));
  await assert.rejects(motionAction(p, owner, { ...order, model: undefined }, true));
  await assert.rejects(motionAction(p, owner, { ...order, model: "untrusted" }, true));
  await assert.rejects(
    motionAction(p, { ...owner, scope: "invite" }, order, true),
  );
  await assert.rejects(
    motionAction(p, owner, { ...order, permission: false }, true),
  );
  await assert.rejects(
    motionAction(p, owner, { ...order, photo: "unowned" }, true),
  );
  await assert.rejects(
    motionAction({ ...p, email: undefined }, owner, order, true),
  );
  await update(p.id, (v) => {
    v.draft.scenes[0].locked = true;
  });
  await assert.rejects(motionAction(p, owner, order, true));
  await update(p.id, (v) => {
    v.draft.scenes[0].locked = false;
  });
  const jobs = await Promise.all([
    motionAction(p, owner, order, true),
    motionAction(p, owner, order, true),
  ]);
  assert.equal(jobs[0].id, jobs[1].id);
  assert.equal((await list("project", true)).length, 1);
  let submits = 0;
  let polls = 0;
  const base = "https://queue.fal.run/" +
    (model === "minimax" ? "minimax/h3-max-turbo" : "meta/muse-video-2");
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string | URL, opts: RequestInit) => {
      const dest = String(url);
      if (dest === base + "/image-to-video") {
        ++submits;
        const input = JSON.parse(String(opts.body));
        assert.match(input.image_url, /^data:image\/jpeg;base64,/);
        assert.equal(input.duration, 5);
        if (model === "minimax") {
          assert.equal(input.enable_safety_checker, true);
          assert.equal(input.prompt_expansion_mode, "disabled");
          assert.equal(input.resolution, "768P");
        } else {
          assert.equal(input.resolution, "720p");
          assert.deepEqual(Object.keys(input).sort(), ["duration", "image_url", "prompt", "resolution"]);
        }
        assert.equal(String(opts.body).includes("We rode up"), false);
        return Response.json({ request_id: "private-fal-id", status_url: "https://evil.test" });
      }
      if (dest === base + "/requests/private-fal-id/status")
        return Response.json({
          status: ++polls > 1 ? "COMPLETED" : "IN_PROGRESS",
        });
      if (dest === base + "/requests/private-fal-id")
        return Response.json({
          video: { url: "https://v3.fal.media/files/test.mp4" },
        });
      if (dest === "https://v3.fal.media/files/test.mp4")
        return new Response(
          new Uint8Array(await readFile("public/films/the-old-bicycle.en.mp4")),
        );
      throw Error("unexpected network request");
    },
  );
  const read = async () => (await get<Project>("project", p.id))!;
  const advance = async () => {
    await update(p.id, (v) => {
      v.motions![0].lease = 0;
    });
    await processMotion(p.id, true);
  };
  await Promise.all([processMotion(p.id, true), processMotion(p.id, true)]);
  assert.equal(
    JSON.stringify(studio(await read())).includes("private-fal-id"),
    false,
  );
  await advance();
  await advance();
  const v = await read();
  assert.equal(submits, 1);
  assert.equal(studio(v).motions[0].model, model);
  assert.equal(v.motions![0].status, "ready");
  const id = v.motions![0].asset!;
  assert.equal((await list("project", true)).length, 0);
  assert.equal(v.draft.scenes[0].clip, undefined);
  const draft = structuredClone(v.draft);
  draft.scenes[0].clip = id;
  assert.equal(validate(draft, v.assets), false);
  const approved = await motionAction(v, owner, {
    operation: "approve",
    scene: scene.id,
    job: jobs[0].id,
  });
  assert.equal(approved.id, id);
  assert.equal(validate(draft, (await read()).assets), true);
  assert.notEqual(version(draft), version(v.draft));
  assert.equal((await read()).assets.find((a) => a.id === id)?.seconds, 5);
  const dir = root + "/output";
  await mkdir(dir, { recursive: true });
  await writeFile(dir + "/photo.jpg", original);
  await writeFile(dir + "/clip.mp4", await load(id));
  const result = await render({
    d: draft,
    files: new Map([
      [photo, dir + "/photo.jpg"],
      [id, dir + "/clip.mp4"],
    ]),
    dir,
    height: 360,
  });
  assert.equal(+result.report.streams[0].duration, 15);
  assert.match(result.captions, /We rode/);
  assert.deepEqual(await load(photo), original);
  await purge(p.id, owner);
  await assert.rejects(load(id));
  await assert.rejects(load(photo));
});
