import { brand } from "../lib/brand";
import { spawn } from "node:child_process";
import { writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import encoder from "@ffmpeg-installer/ffmpeg";
import probe from "@ffprobe-installer/ffprobe";
import { timeline, type Draft, vtt } from "../lib/timeline";
import { checkInstruments, soundtrack } from "./music";
import { frames, fps, type Shot, type Camera } from "./camera";
const ff = process.env.FFMPEG_PATH || encoder.path;
const fp = process.env.FFPROBE_PATH || probe.path;
async function run(
  cmd: string,
  args: string[],
  cwd: string,
  signal?: AbortSignal,
) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      windowsHide: true,
      timeout: 180000,
      signal,
    });
    let out = "",
      err = "";
    child.stdout.on("data", (x) => (out += x));
    child.stderr.on("data", (x) => (err = (err + x).slice(-800)));
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolve(out)
        : reject(new Error("Media command failed " + err)),
    );
  });
}
export async function inspect(file: string, cwd = process.cwd()) {
  return JSON.parse(
    await run(
      fp,
      ["-v", "error", "-of", "json", "-show_streams", "-show_format", file],
      cwd,
    ),
  ) as {
    streams: {
      codec_name: string;
      width: number;
      height: number;
      pix_fmt: string;
      duration: string;
      start_time: string;
      channels?: number;
      nb_frames?: string;
    }[];
    format: { duration: string; size: string; tags?: Record<string, string> };
  };
}
export async function checkWorker() {
  checkInstruments();
  await run(ff, ["-version"], process.cwd());
  await run(fp, ["-version"], process.cwd());
}

type Options = {
  directorFile?: string;
  d: Draft;
  dir: string;
  height: number;
  uploadLimit?: number;
  vertical?: boolean;
  files: Map<string, string>;
  signal?: AbortSignal;
  spans?: Shot[];
  progress?: (n: number) => Promise<void>;
  // A production may supply pre-authored location layers and sound design.
  // This is a worker-only input. No paths or commands come from the draft.
  camera?: Camera;
  drive?: boolean;
  delays?: number[];
};
export async function render({
  directorFile,
  d,
  dir,
  height,
  uploadLimit,
  files,
  vertical,
  signal,
  spans,
  progress,
  camera,
  drive,
  delays,
}: Options) {
  const w = vertical ? 720 : Math.round((height * 16) / 9),
    h = vertical ? 1280 : height;
  let cuts = spans || timeline(d);
  if (vertical)
    cuts = cuts
      .filter((s) => s.start < 30)
      .map((s) => ({
        ...s,
        length: Math.min(s.length, 30 - s.start),
        end: Math.min(30, s.end),
      }));
  const total = cuts.at(-1)!.end;
  const dialogue = new Int16Array(48000 * total);
  for (const [i, s] of cuts.entries()) {
    signal?.throwIfAborted();
    const source = s.voice || s.clip;
    if (!source || s.muted) continue;
    const delay = delays?.[i] ?? 0;
    const len = Math.min(s.length - delay, s.voice ? s.audioLength : s.length);
    if (len <= 0) throw Error("No time for voice");
    await run(
      ff,
      [
        "-loglevel",
        "error",
        "-y",
        "-nostdin",
        "-protocol_whitelist",
        "file,pipe",
        "-ss",
        String(s.voice ? s.trim : 0),
        "-t",
        String(len),
        "-i",
        files.get(source)!,
        "-vn",
        "-af",
        "highpass=f=60,loudnorm=I=-20:TP=-4:LRA=9",
        "-ac",
        "1",
        "-ar",
        "48000",
        "-f",
        "s16le",
        "voice.raw",
      ],
      dir,
      signal,
    );
    const audio = await readFile(path.join(dir, "voice.raw"));
    if (audio.length < 100) throw Error("Empty voice");
    const samples = Math.min(
      Math.floor(audio.length / 2),
      Math.floor(len * 48000),
    );
    const start = Math.round((s.start + delay) * 48000);
    for (let n = 0; n < samples; n++) {
      const fade = Math.min(1, n / 120, (samples - 1 - n) / 250);
      dialogue[start + n] = audio.readInt16LE(2 * n) * fade;
    }
  }
  await writeFile(
    path.join(dir, "mix.raw"),
    soundtrack(dialogue, d.music, drive),
  );
  const out = vertical ? "vertical.mp4" : "film.mp4";
  signal?.throwIfAborted();
  const child = spawn(
    ff,
    [
      "-y",
      "-v",
      "error",
      "-nostdin",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-video_size",
      w + "x" + h,
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-i",
      "mix.raw",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-threads",
      "4",
      "-crf",
      h > 720 ? "18" : h >= 720 ? "20" : "21",
      // Keep long cloud cuts within the storage limit. Leave headroom for
      // the 192 kbit/s audio, container overhead and encoder buffer.
      ...(uploadLimit
        ? [
            "-maxrate",
            Math.floor((uploadLimit * 8) / total / 1000 - 230) + "k",
            "-bufsize",
            "3000k",
          ]
        : []),
      "-pix_fmt",
      "yuv420p",
      "-g",
      "48",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-map_metadata",
      "-1",
      "-metadata",
      "title=" + brand,
      "-metadata",
      "artist=" + brand,
      "-movflags",
      "+faststart",
      "-t",
      String(total),
      out,
    ],
    { cwd: dir, windowsHide: true, signal, timeout: 900000 },
  );
  let errors = "";
  child.stderr.on("data", (chunk) => (errors = (errors + chunk).slice(-900)));
  const closed = new Promise<void>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error("Video encoding failed " + errors)),
    );
  });
  try {
    await Promise.all([
      closed,
      pipeline(
        frames({ d, files, cuts, w, h, camera, signal, progress, directorFile }),
        child.stdin,
        { signal },
      ),
    ]);
  } catch (e) {
    child.kill();
    await closed.catch(() => {});
    throw e;
  }
  const report = await inspect(out, dir);
  const [video, audio] = report.streams;
  if (
    video?.codec_name !== "h264" ||
    video.width !== w ||
    video.height !== h ||
    video.pix_fmt !== "yuv420p" ||
    Number(video.nb_frames) !== Math.round(total * fps) ||
    audio?.codec_name !== "aac" ||
    audio.channels !== 2 ||
    Math.abs(+audio.duration - total) > 0.15 ||
    Math.abs(+video.duration - total) > 0.1 ||
    +report.format.size < 5000
  )
    throw Error("Output verification failed");
  return { file: path.join(dir, out), captions: vtt(d, cuts), report };
}
