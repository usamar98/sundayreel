import { readFile, writeFile, mkdir } from "node:fs/promises";
import { inspect } from "../worker/render";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import assert from "node:assert/strict";
import { films, storyData } from "../lib/films";
import sharp from "sharp";
const run = promisify(execFile);
async function main() {
  const rows = [];
  await mkdir("docs/qa", { recursive: true });
  for (const de of [false, true]) {
    const gallery = films.map((f) => storyData(f, de));
    const full = "/films/the-saturday-bus." + (de ? "de" : "en");
    for (const story of [
      ...gallery,
      {
        video: full + ".mp4",
        poster: "/stills/6.webp",
        captions: full + ".vtt",
        lines: [],
        slug: "the-saturday-bus",
      },
    ]) {
      const extra = ["first-pancake", "kitchen-dance"].includes(story.slug);
      const poster = await sharp("public" + story.poster).metadata();
      assert(poster.width > 300);
      for (const variant of extra ? ["", ".landscape", ".vertical"] : [""]) {
        const file = "public" + story.video.replace(".mp4", variant + ".mp4"),
          report = await inspect(file),
          [v, a] = report.streams;
        const length = story.slug === "the-saturday-bus" ? 92 : 15;
        const expect =
          length === 92 || variant === ".landscape"
            ? [1920, 1080]
            : variant === ".vertical"
              ? [1080, 1920]
              : story.slug === "the-long-way-home"
                ? de
                  ? [1920, 1080]
                  : [1280, 720]
                : [1080, 1080];
        assert.deepEqual([v.width, v.height], expect, file);
        assert.equal(v.codec_name, "h264");
        assert.equal(a.codec_name, "aac");
        assert.equal(v.pix_fmt, "yuv420p");
        assert.equal(Number(v.nb_frames), length * 24);
        assert(Math.abs(+report.format.duration - length) < 0.1);
        const vtt = await readFile(file.replace(".mp4", ".vtt"), "utf8");
        assert(vtt.startsWith("WEBVTT"));
        assert.doesNotMatch(vtt + JSON.stringify(report), /sunday[\W_]*reels?/i, file);
        for (const [i, line] of story.lines.entries()) {
          assert(
            vtt.replace(/\s+/g, " ").includes(line.replace(/\s+/g, " ")),
            file + " caption " + i,
          );
          const n = story.slug === "the-long-way-home" ? [0, 5, 9][i] : i * 5;
          assert(
            vtt.includes("00:00:" + String(n).padStart(2, "0") + ".000 -->"),
            file + " time " + n,
          );
        }
        // Actually seek into and decode three separate pictures. Reject identical or empty images.
        const frames: Buffer[] = [];
        for (const t of [1.2, length / 2, length - 1.5]) {
          const { stdout } = await run(
            ffmpeg.path,
            [
              "-v",
              "error",
              "-ss",
              String(t),
              "-i",
              file,
              "-frames:v",
              "1",
              "-vf",
              "scale=224:126",
              "-f",
              "rawvideo",
              "-pix_fmt",
              "gray",
              "pipe:1",
            ],
            { encoding: "buffer" },
          );
          assert(stdout.length === 224 * 126 && stdout.some((v) => v > 70));
          assert(!frames.some((x) => x.equals(stdout)));
          frames.push(stdout);
        }
        rows.push({
          file,
          language: de ? "de" : "en",
          duration: length,
          dimensions: expect.join("x"),
          video: v.codec_name,
          audio: a.codec_name,
          frames: frames.length,
        });
        console.log("ok", file);
      }
    }
  }
  await writeFile("docs/qa/gallery-media.json", JSON.stringify(rows, null, 2));
}
void main();
