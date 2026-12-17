import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import encoder from "@ffmpeg-installer/ffmpeg";
import type { Project, Session } from "../lib/model";

process.env.REEL_MODE = "local";
process.env.NEXT_PUBLIC_ORIGIN = "http://127.0.0.1:3210";
process.env.REEL_DATA = "tmp/reading-test-" + process.pid;
process.env.FAL_KEY = "mocked-test-key";
process.env.ENABLE_AI = "0";
process.env.NEXT_PUBLIC_CATALOG = "cinema";
const ffmpeg = process.env.FFMPEG_PATH || encoder.path;
const fixture = (seconds: number) =>
  execFileSync(
    ffmpeg,
    [
      "-nostdin",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=700:duration=" + seconds,
      "-c:a",
      "libmp3lame",
      "-b:a",
      "128k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    { windowsHide: true },
  );

test("narration uses four language/voice combinations, respects recordings and reuses the reviewed proof in a paid render", async (t) => {
  const { get, set, root } = await import("../lib/db");
  const {
    project,
    update,
    readingsFor,
    schedule,
    newOrder,
    settle,
    version,
    keys,
    studio,
    purge,
  } = await import("../lib/projects");
  const { append, fitPace, projectRequirements, details, draftSchema } =
    await import("../lib/timeline");
  const { offers } = await import("../lib/catalog");
  const { canRead, withReadings } = await import("../lib/voiceover");
  const { prepareReading } = await import("../lib/narration");
  const { load } = await import("../lib/store");
  const { render } = await import("../worker/render");
  const { stockVoice } = await import("../lib/fal");
  const p = project();
  const owner: Session = {
    pid: p.id,
    scope: "owner",
    epoch: 0,
    until: p.expires,
  };
  p.rights = Date.now();
  p.draft.name = "Mama";
  p.draft.tier = "short";
  p.draft.language = "de";
  p.draft.narration = "male";
  p.draft.music = false;
  for (const [i, line] of [
    "Dein erster Pfannkuchen.",
    "Du warst schon wach.",
    "Mein eigener Ton.",
    "Eine stille Szene.",
    "Für dich.",
  ].entries()) {
    p.assets.push({
      id: "voiceover-test-photo-" + i,
      kind: "photo",
      seconds: 0,
      format: "image/jpeg",
    });
    p.draft = append(p.draft, "voiceover-test-photo-" + i, line);
  }
  p.draft = fitPace(p.draft, offers.short)!;
  p.draft.scenes.at(-1)!.chapter = "Dedication";
  p.draft.scenes.forEach((s) => (s.approved = true));
  const [first, second, recording, muted, end] = p.draft.scenes;
  second.locked = true;
  muted.muted = true;
  recording.voice = "voiceover-test-original";
  recording.audioLength = 3;
  p.assets.push({
    id: "voiceover-test-original",
    kind: "audio",
    seconds: 3,
    format: "audio/mpeg",
  });
  assert.deepEqual(projectRequirements(p), []);
  assert.equal(
    canRead({ ...first, clip: "video" }, [
      { id: "video", kind: "video", format: "video/mp4", seconds: 3 },
    ]),
    false,
  );
  assert.equal(
    canRead({ ...first, clip: "video" }, [
      {
        id: "video",
        kind: "video",
        format: "video/mp4",
        seconds: 3,
        hasAudio: false,
      },
    ]),
    true,
  );
  assert.ok(
    !draftSchema.safeParse({ ...p.draft, narration: "arbitrary-voice-id" })
      .success,
  );
  await set("project", p.id, p);
  const read = async () => (await get<Project>("project", p.id))!;
  const audio = fixture(1);
  let returned = audio;
  let failure = false;
  const calls: Record<string, string>[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    if (String(url) === "https://v3.fal.media/files/test.mp3")
      return new Response(new Uint8Array(returned));
    assert.equal(url, "https://fal.run/fal-ai/elevenlabs/tts/turbo-v2.5");
    assert.equal(new Headers(opts.headers).get("X-Fal-Store-IO"), "0");
    calls.push(JSON.parse(String(opts.body)));
    if (failure) return new Response("unavailable", { status: 503 });
    return Response.json({
      audio: { url: "https://v3.fal.media/files/test.mp3" },
    });
  });
  const body = { id: first.id, permission: true, revision: 0, full: false };
  const make = (id: string) =>
    prepareReading(p, owner, { ...body, id, full: true }, true);
  for (const invalid of [
    { permission: false },
    { revision: 1 },
    { id: second.id },
    { id: recording.id },
    { id: muted.id },
  ])
    await assert.rejects(
      prepareReading(p, owner, { ...body, ...invalid }, true),
    );
  await assert.rejects(
    prepareReading(p, { ...owner, scope: "invite" }, body, true),
  );
  await assert.rejects(prepareReading(p, owner, body));
  await assert.rejects(make(second.id));
  assert.equal(calls.length, 0);
  assert.throws(() => schedule(p, "opening"), /preparing/);
  await Promise.allSettled([
    prepareReading(p, owner, body, true),
    prepareReading(p, owner, body, true),
  ]);
  const opening = await read();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, first.line);
  assert.equal(calls[0].language_code, "de");
  assert.equal(calls[0].voice, stockVoice("de", "male"));
  assert.ok(!JSON.stringify(calls[0]).includes("voiceover-test-photo-0"));
  assert.equal(opening.readingAttempts, 1);
  const sample = schedule(opening, "opening");
  const take = sample.snapshot.scenes[0].voice!;
  assert.ok(take);
  assert.equal(opening.draft.scenes[0].voice, undefined);
  assert.ok((await load(take)).equals(audio));
  assert.equal(JSON.stringify(studio(opening)).includes("readingKey"), false);
  assert.equal(
    withReadings(opening.draft, readingsFor(opening)).scenes[0].voice,
    take,
  );
  const dir = root + "/output";
  await mkdir(dir, { recursive: true });
  await writeFile(dir + "/speech.mp3", audio);
  const film = await render({
    d: sample.snapshot,
    files: new Map([
      ["voiceover-test-photo-0", "public/stills/0.webp"],
      [take, dir + "/speech.mp3"],
    ]),
    dir,
    height: 360,
  });
  assert.equal(Number(film.report.streams[0].duration), 15);
  const pcm = execFileSync(
    ffmpeg,
    [
      "-nostdin",
      "-v",
      "error",
      "-i",
      film.file,
      "-t",
      "1",
      "-ac",
      "1",
      "-f",
      "s16le",
      "pipe:1",
    ],
    { windowsHide: true },
  );
  assert.ok(pcm.some((value) => value !== 0));
  for (const language of ["en", "de"] as const) {
    for (const narration of ["female", "male"] as const) {
      await update(p.id, (v) => {
        v.draft.language = language;
        v.draft.narration = narration;
      });
      await prepareReading(p, owner, body, true);
      assert.ok(
        calls.some(
          (c) =>
            c.voice === stockVoice(language, narration) &&
            c.language_code === language,
        ),
      );
    }
  }
  assert.notEqual(stockVoice("en", "male"), stockVoice("en", "female"));
  assert.equal(calls.length, 4);
  await update(p.id, (v) => {
    v.kept = true;
  });
  await make(first.id);
  await assert.rejects(make(recording.id));
  await assert.rejects(make(muted.id));
  assert.equal(calls.length, 4);
  await make(second.id);
  await make(end.id);
  const ready = await read();
  assert.equal(details(ready.draft).notes, 1);
  const proof = schedule(ready, "proof");
  assert.equal(proof.snapshot.scenes[0].voice, take);
  assert.ok(proof.snapshot.scenes[1].voice);
  assert.equal(proof.snapshot.scenes[2].voice, "voiceover-test-original");
  assert.equal(proof.snapshot.scenes[3].voice, undefined);
  assert.ok(proof.snapshot.scenes[4].voice);
  assert.equal(details(proof.snapshot).seconds, 90);
  assert.deepEqual(projectRequirements(ready), []);
  proof.status = "ready";
  proof.reviewedAt = Date.now();
  const order = newOrder(ready);
  assert.equal(order.amount, 2900);
  assert.ok(settle(ready, order.id, "paid", 2900, "usd"));
  assert.deepEqual(ready.jobs.at(-1)?.snapshot.scenes, proof.snapshot.scenes);
  assert.equal(calls.length, 6);
  assert.ok(keys(ready).includes(take));
  assert.notEqual(
    version(ready.draft),
    version({ ...ready.draft, narration: "female" }),
  );
  const silent = { ...ready.draft, narration: "off" as const };
  assert.deepEqual(readingsFor(ready, silent), []);
  assert.equal(
    schedule(ready, "opening", silent).snapshot.scenes[0].voice,
    undefined,
  );
  await update(p.id, (v) => {
    v.draft.scenes[0].line = "Noch ein Satz.";
  });
  failure = true;
  await assert.rejects(make(first.id), /unavailable/);
  assert.equal((await read()).readingClaims?.length, 0);
  failure = false;
  returned = fixture(16);
  await assert.rejects(make(first.id), /longer than this scene/);
  await assert.rejects(make(first.id), /longer than this scene/);
  assert.equal(calls.length, 8);
  const awaitedProject = await read();
  assert.throws(() => schedule(awaitedProject, "opening"), /preparing/);
  await purge(p.id, owner);
  await assert.rejects(load(take));
});
