import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { append, empty, timeline, vtt } from "../lib/timeline";
import { frames, fps } from "../worker/camera";
import { soundtrack } from "../worker/music";
import { inspect } from "../worker/render";
import { sampleLines } from "../lib/catalog";

test("moving shots dissolve without shortening the cut, moving captions, or flashing black", async () => {
  const d = append(append(empty(), "bag", "Opening"), "family", "Next");
  d.scenes[1].hold = 4;
  d.captions = "file";
  const files = new Map([
    ["bag", "public/stills/duffel.webp"],
    ["family", "public/stills/cover-1536.webp"],
  ]);
  const cuts = timeline(d);
  let frame = 0;
  const seen = new Set<string>();
  const progress: number[] = [];
  for await (const pixels of frames({
    d,
    cuts,
    files,
    w: 160,
    h: 90,
    progress: async (n) => {
      progress.push(n);
    },
  })) {
    if (frame >= 4 * fps && frame < 6 * fps)
      seen.add(createHash("sha1").update(pixels).digest("hex"));
    if (Math.abs(frame - 15 * fps) < 16) {
      let luma = 0;
      for (let i = 0; i < pixels.length; i += 4) luma += pixels[i + 1];
      assert(luma / 160 / 90 > 22);
    }
    frame++;
  }
  assert.equal(frame, 19 * fps);
  assert(seen.size > 40);
  assert.deepEqual(progress, [1, 2]);
  assert.match(vtt(d, cuts), /00:00:15.000 --> 00:00:19.000/);
});
test("music is stereo, bounded under loud dialogue and optional", () => {
  const voice = new Int16Array(48000 * 15);
  assert(soundtrack(voice, false).every((v) => v === 0));
  voice.fill(32000, 48000, 96000);
  const pcm = soundtrack(voice, true);
  assert.equal(pcm.length, voice.length * 4);
  let peak = 0,
    wide = false;
  for (let n = 0; n < pcm.length; n += 4) {
    const l = pcm.readInt16LE(n),
      r = pcm.readInt16LE(n + 2);
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    if (Math.abs(l - r) > 200) wide = true;
  }
  assert(peak < 29000 && peak > 24000 && wide);
});
test("opening has the three source lines, 360 pictures and a stereo mix", async () => {
  const text = await readFile("public/long-way.vtt", "utf8");
  for (const line of sampleLines) assert(text.includes(line));
  const { streams, format } = await inspect("public/long-way.mp4");
  assert.equal(Number(format.duration), 15);
  assert.equal(Number(streams[0].nb_frames), 360);
  assert.equal(streams[1].channels, 2);
});
