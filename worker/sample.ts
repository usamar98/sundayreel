import { mkdtemp, rm, copyFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { append, empty } from "../lib/timeline";
import { sampleLines } from "../lib/catalog";
import { render } from "./render";
import { longWayHome } from "./drive";

async function sample() {
  await mkdir(".private", { recursive: true });
  const dir = await mkdtemp(path.resolve(".private/sample-"));
  try {
    const files = new Map<string, string>();
    const d = sampleLines.reduce((draft, line, i) => {
      const photo = ["duffel", "meadow", "cover-1536"][i],
        voice = "narration" + i;
      files.set(photo, path.resolve("public/stills", photo + ".webp"));
      files.set(voice, path.resolve("worker/assets/the-long-way-home", i + ".wav"));
      return append(draft, photo, line, {
        id: voice,
        kind: "narrator",
        seconds: [3.84, 2.37, 3.38][i],
        format: "audio/wav",
      });
    }, empty());
    d.scenes.forEach((s) => {
      s.zoom = 1.01;
      s.chapter = "Opening";
    });
    const spans = d.scenes.map((s, i) => ({
      ...s,
      start: [0, 5, 9][i],
      end: [5, 9, 15][i],
      length: [5, 4, 6][i],
    }));
    const clean = process.argv.includes("--clean");
    const master = clean || process.argv.includes("--master");
    if (clean) d.captions = "file";
    const { file, captions, report } = await render({
      d,
      dir,
      height: master ? 1080 : 720,
      files,
      spans,
      delays: [0.72, 0.42, 0.48],
      camera: longWayHome,
      drive: true,
    });
    const name = master
      ? "docs/qa/the-long-way-home" + (clean ? "-clean" : "")
      : "public/long-way";
    await mkdir(path.dirname(name), { recursive: true });
    await copyFile(file, name + ".mp4");
    await writeFile(name + ".vtt", captions);
    console.log(name, report.format.duration, report.format.size);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
void sample();
