import { brand } from "../lib/brand";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { mkdir, writeFile, mkdtemp, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import encoder from "@ffmpeg-installer/ffmpeg";
import { films, shot, storyData, type Story } from "../lib/films";
import { soundtrack } from "./music";
import { inspect, render } from "./render";
import { append, empty } from "../lib/timeline";
import { longWayHome } from "./drive";
import { ease } from "./camera";
import { saturdayShots } from "../tests/saturdays";

for (const [k, p] of Object.entries({
  R: "fraunces-latin-wght-normal",
  I: "fraunces-latin-wght-italic",
  S: "dm-sans-latin-wght-normal",
})) {
  if (!GlobalFonts.registerFromPath("public/book/" + p + ".woff2", "Book" + k))
    throw Error("Missing typeface");
}
const root = "public/films/";
const font = (size: number, face = "R") =>
  (face === "S" ? "bold " : "") + size + "px Book" + face;
function split(line: string) {
  if (line.includes("\n")) return line.split("\n");
  const n = line.split(" ");
  let a = 1;
  for (let i = 1; i < n.length; i++)
    if (
      Math.abs(n.slice(0, i).join(" ").length - line.length / 2) <
      Math.abs(n.slice(0, a).join(" ").length - line.length / 2)
    )
      a = i;
  return [n.slice(0, a).join(" "), n.slice(a).join(" ")];
}
async function short(f: Story, de: boolean, format: string, dir: string) {
  const data = storyData(f, de);
  const base =
    root + f.slug + "." + data.lang + (format === "square" ? "" : "." + format);
  if (existsSync(base + ".mp4") && !process.argv.includes("--force")) return;
  const w = format === "landscape" ? 1920 : 1080,
    h = format === "vertical" ? 1920 : 1080;
  const photos = await Promise.all(
    [0, 1, 2].map((i) => loadImage("public" + shot(f.slug, i))),
  );
  const score =
    f.slug === "kitchen-dance"
      ? "waltz"
      : f.slug === "first-pancake"
        ? "morning"
        : undefined;
  const mix = path.join(dir, "mix.raw");
  await writeFile(
    mix,
    soundtrack(new Int16Array(15 * 48000), true, false, score),
  );
  const file = path.join(dir, "short.mp4");
  const ff = spawn(
    encoder.path,
    [
      "-v",
      "error",
      "-y",
      "-nostdin",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      w + "x" + h,
      "-r",
      "24",
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-i",
      mix,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-threads",
      "4",
      "-preset",
      "veryfast",
      "-crf",
      "19",
      "-g",
      "48",
      "-map_metadata",
      "-1",
      "-metadata",
      "title=" + brand,
      "-metadata",
      "artist=" + brand,
      "-movflags",
      "+faststart",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-t",
      "15",
      file,
    ],
    { windowsHide: true },
  );
  const canvas = createCanvas(w, h),
    ctx = canvas.getContext("2d");
  const wide = w > h,
    ph = h === 1920 ? 1120 : wide ? 800 : 716;
  function picture(i: number, t: number) {
    const im = photos[i],
      u = ease((t - i * 5 + 0.3) / 5.6);
    const scale =
      Math.max(w / im.width, ph / im.height) *
      (1 + 0.045 * (i === 1 ? 1 - u : u));
    const x = w - im.width * scale,
      y = ph - im.height * scale;
    ctx.drawImage(
      im,
      x * (0.5 + 0.032 * (u - 0.5)),
      y * 0.52,
      im.width * scale,
      im.height * scale,
    );
  }
  const boxes = data.lines.map((line, i) => {
    const layer = createCanvas(w, h - ph),
      c = layer.getContext("2d");
    c.fillStyle = "#FCF6E9";
    c.fillRect(0, 0, w, h - ph);
    c.textAlign = "center";
    c.textBaseline = "top";
    c.fillStyle = "#9E4222";
    c.font = font(wide ? 20 : 25, "S");
    const off = wide ? -12 : h > 1080 ? 66 : 0;
    c.fillText(data.label.toUpperCase(), w / 2, off + 32);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = k === i ? "#9E4222" : "#d9c5a4";
      c.fillRect(w / 2 - 61 + 43 * k, off + (wide ? 59 : 81), 36, 5);
    }
    const lines = split(line);
    let size = wide ? 58 : 68;
    while (
      size > 34 &&
      lines.some((l, k) => {
        c.font = font(size, k ? "I" : "R");
        return c.measureText(l).width > w - 96;
      })
    )
      size--;
    lines.forEach((l, k) => {
      c.font = font(size, k ? "I" : "R");
      c.fillStyle = k ? "#934325" : "#302719";
      c.fillText(l, w / 2, off + (wide ? 87 : 114) + k * size * 1.14);
    });
    return layer;
  });
  async function* frames() {
    for (let n = 0; n < 360; n++) {
      const t = n / 24,
        i = Math.floor(t / 5),
        edge = Math.round(t / 5),
        delta = t - edge * 5;
      if (edge > 0 && edge < 3 && Math.abs(delta) < 0.2) {
        picture(edge - 1, t);
        ctx.globalAlpha = ease((delta + 0.2) / 0.4);
        picture(edge, t);
        ctx.globalAlpha = 1;
      } else picture(i, t);
      ctx.drawImage(boxes[i], 0, ph);
      yield canvas.data();
    }
  }
  let stderr = "";
  ff.stderr.on("data", (v) => (stderr += v));
  await Promise.all([
    pipeline(frames(), ff.stdin),
    new Promise<void>((resolve, reject) => {
      ff.on("error", reject);
      ff.on("close", (code) => (code ? reject(Error(stderr)) : resolve()));
    }),
  ]);
  const report = await inspect(file);
  if (
    report.streams[0].nb_frames !== "360" ||
    report.streams[1].codec_name !== "aac"
  )
    throw Error("Short verification failed");
  await copyFile(file, base + ".mp4");
  const tc = (n: number) => "00:00:" + String(n * 5).padStart(2, "0") + ".000";
  await writeFile(
    base + ".vtt",
    "WEBVTT\n\n" +
      data.lines
        .map((s, i) => tc(i) + " --> " + tc(i + 1) + "\n" + s + "\n")
        .join("\n"),
  );
  console.log(base, w, h, report.format.size);
}
async function documentary(de: boolean, dad: boolean, dir: string) {
  const base =
    root +
    (dad ? "the-long-way-home" : "the-saturday-bus") +
    (de ? ".de" : ".en");
  if (existsSync(base + ".mp4") && !process.argv.includes("--force")) return;
  const d = empty(),
    files = new Map<string, string>();
  const german = [
    "Papa, weißt du noch, die Delle im Kombi? Wir nannten ihn den Samstagsbus. Ganz hinten waren die besten Plätze der Welt.",
    "",
    "Am Ende unserer Straße hast du mir das Radfahren beigebracht. Ich bin gefahren, aber du bist gerannt.",
    "",
    "",
    "Ich erinnere mich an die Brote in der blauen Dose. Und an den Blick von deinen Schultern. Ich konnte die ganze Bucht sehen.",
    "",
    "Bei uns war an Geburtstagen auf zwei Dinge Verlass. Zu wenig Kerzen. Und du und Mama, die als Erste getanzt haben.",
    "",
    "",
    "Ich dachte immer, es ging um die Ausflüge. Dabei war es die Zeit mit dir. Alles Gute, Papa. Samstags halte ich mir immer noch Zeit für dich frei.",
  ];
  if (!dad) d.name = de ? "Der Samstagsbus" : "The Saturday Bus";
  const shots = dad
    ? [0, 1, 2].map((i) => ({
        photo: ["duffel", "meadow", "cover-1536"][i],
        line: films[0].captions[1][i],
        x: 50,
        y: 50,
        hold: [5, 4, 6][i],
      }))
    : saturdayShots;
  for (const [i, s] of shots.entries()) {
    files.set(s.photo, path.resolve("public/stills", s.photo + ".webp"));
    const line = (!dad && de ? german[i] : s.line) || "";
    Object.assign(d, append(d, s.photo, line));
    Object.assign(d.scenes[i], {
      hold: s.hold,
      x: s.x,
      y: s.y,
      zoom: 1.01,
      chapter:
        dad || i === 0
          ? "Opening"
          : i === shots.length - 1
            ? "Dedication"
            : "Memories",
    });
  }
  const out = await render({
    d,
    dir,
    files,
    height: 1080,
    drive: dad,
    camera: dad ? longWayHome : undefined,
    spans: dad
      ? d.scenes.map((s, i) => ({
          ...s,
          start: [0, 5, 9][i],
          end: [5, 9, 15][i],
          length: [5, 4, 6][i],
        }))
      : undefined,
  });
  await copyFile(out.file, base + ".mp4");
  await writeFile(base + ".vtt", out.captions);
  console.log(base, out.report.format);
}
async function generate() {
  await mkdir(".private", { recursive: true });
  await mkdir(root, { recursive: true });
  const dir = await mkdtemp(path.resolve(".private/cuts-"));
  const only = process.argv.slice(2).filter((x) => !x.startsWith("--"));
  const wanted = (id: string) => !only.length || only.includes(id);
  try {
    for (const f of films.slice(1))
      if (wanted(f.slug))
        for (const de of [false, true]) await short(f, de, "square", dir);
    if (wanted("the-long-way-home")) await documentary(true, true, dir);
    if (wanted("the-saturday-bus"))
      for (const de of [false, true]) await documentary(de, false, dir);
    for (const f of films.slice(1, 3))
      if (wanted(f.slug))
        for (const de of [false, true])
          for (const format of ["landscape", "vertical"])
            await short(f, de, format, dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
void generate();
