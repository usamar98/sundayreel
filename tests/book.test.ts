import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { append, empty, validate } from "../lib/timeline";
import { proposed, projectBook, validBook } from "../lib/book";
import { version } from "../lib/projects";
import { render } from "../worker/render";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ff from "@ffmpeg-installer/ffmpeg";

test("book selects real scenes, ignores hidden spreads and binds approval to an exact cut", () => {
  let d = empty();
  for (let n = 0; n < 8; n++) d = append(d, "photo" + n, "Memory " + n);
  d.scenes[4].pair = d.scenes[5].photo;
  d.scenes[1].clip = "video";
  d.book = proposed(d);
  assert.equal(d.book.spreads.length, 6);
  const hash = version(d),
    opening = version(d, true);
  d.book.spreads[1].hidden = true;
  d.book.approved = true;
  assert.notEqual(version(d), hash);
  assert.equal(version(d, true), opening);
  const b = projectBook(d, "film", "vtt");
  assert.equal(b.pages.length, 5);
  assert(!b.pages.some((p) => p.clip === "video"));
  assert(b.pages.some((p) => p.mode === "pair"));
  d.book.spreads[0].scene = crypto.randomUUID();
  assert.equal(validBook(d), false);
  assert.equal(validate(d, []), false);
});
test("a scene clip is decoded into the documentary, with the original caption preserved", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "scenes-of-us-video-"));
  try {
    const d = append(empty(), "photo", "Am Sonntag.");
    d.music = false;
    d.scenes[0].clip = "clip";
    const files = new Map([
      ["photo", path.resolve("public/stills/3.webp")],
      ["clip", path.resolve("public/films/first-pancake.de.mp4")],
    ]);
    const result = await render({ d, dir, files, height: 180 });
    assert.equal(Number(result.report.format.duration), 15);
    assert.match(result.captions, /Am Sonntag/);
    const exec = promisify(execFile);
    const { stdout } = await exec(
      ff.path,
      [
        "-v",
        "error",
        "-ss",
        "1",
        "-i",
        result.file,
        "-vframes",
        "1",
        "-vf",
        "scale=320:180",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "gray",
        "pipe:1",
      ],
      { encoding: "buffer" },
    );
    // Centered square film has narrow dark borders and a cream caption panel.
    assert(stdout[35 * 320 + 10] < 55);
    assert(stdout[130 * 320 + 95] > 185);
    const audio = await exec(
      ff.path,
      [
        "-v",
        "error",
        "-ss",
        "2",
        "-i",
        result.file,
        "-vn",
        "-t",
        "1",
        "-f",
        "s16le",
        "pipe:1",
      ],
      { encoding: "buffer" },
    );
    assert(audio.stdout.some((n) => n > 50));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
