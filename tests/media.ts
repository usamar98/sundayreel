import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import assert from "node:assert/strict";
import encoder from "@ffmpeg-installer/ffmpeg";
import { render, inspect } from "../worker/render";
import { append, empty, estimate } from "../lib/timeline";
import { brand } from "../lib/brand";
import { lines } from "./fixture";
import { randomUUID } from "node:crypto";
const cmd = promisify(execFile);
async function main() {
  const dir = path.resolve(".private/media-" + randomUUID());
  await mkdir(dir, { recursive: true });
  try {
    const voice = path.join(dir, "voice.wav");
    await cmd(encoder.path, [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=420:duration=3",
      "-ar",
      "48000",
      voice,
    ]);
    const files = new Map<string, string>([["voice", voice]]);
    let d = empty();
    d.name = "Sample";
    d.music = false;
    d.tier = "short";
    d.captions = "file";
    for (let i = 0; i < 4; i++) {
      files.set("img" + i, path.resolve("public/stills/" + i + ".webp"));
      d = append(d, "img" + i, lines[i]);
      d.scenes[i].hold = i === 0 ? 15 : 10;
    }
    d.scenes[1].voice = "voice";
    d.scenes[1].audioLength = 2;
    d.scenes[1].trim = 0.5;
    d.scenes[2].pair = "img0";
    d.scenes[3].rotation = 90;
    const report = await render({ dir, d, height: 720, files });
    assert.equal(
      +report.report.format.duration,
      estimate(4, 15, 10, [2], [], 10),
    );
    assert.equal(report.report.streams[0].height, 720);
    assert.equal(report.report.format.tags?.title, brand);
    assert.equal(report.report.format.tags?.artist, brand);
    const pcm = path.join(dir, "audio.raw");
    await cmd(encoder.path, [
      "-v",
      "error",
      "-i",
      report.file,
      "-f",
      "s16le",
      "-ac",
      "1",
      "-ar",
      "48000",
      pcm,
    ]);
    const b = await readFile(pcm);
    const rms = (t: number) => {
      let n = 0;
      for (let i = 0; i < 12000; i++) {
        const v = b.readInt16LE(2 * (t * 48000 + i));
        n += v * v;
      }
      return Math.round(Math.sqrt(n / 12000));
    };
    assert(rms(14) < 20 && rms(15.5) > 500 && rms(17.5) < 20);
    console.log(
      "HD",
      report.report.format.duration,
      "Speech window RMS",
      rms(14),
      rms(15.5),
      rms(17.5),
    );
    d.tier = "extended";
    d.captions = "burn";
    for (let i = 4; i < 15; i++) {
      files.set("img" + i, path.resolve("public/stills/" + (i % 9) + ".webp"));
      d = append(d, "img" + i, lines[i % 8]);
      d.scenes[i].hold = 13;
    }
    const vertical = await render({
      dir,
      d,
      height: 1080,
      vertical: true,
      files,
    });
    const info = await inspect(vertical.file);
    assert.equal(info.streams[0].height, 1280);
    assert.equal(+info.format.duration, 30);
    console.log(
      "Vertical",
      info.streams[0].width,
      info.streams[0].height,
      +info.format.duration,
    );
    const extended = await render({ dir, d, height: 1080, files });
    assert.equal(+extended.report.format.duration, 188);
    await writeFile(
      "docs/qa/media.json",
      JSON.stringify(
        {
          hd: report.report,
          vertical: info,
          extended: extended.report,
          voiceRMS: [rms(14), rms(15.5), rms(17.5)],
        },
        null,
        2,
      ),
    );
    console.log("Extended", extended.report.format.duration);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
void main();
