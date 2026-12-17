import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { mkdtemp, writeFile, readFile, unlink, rmdir } from "node:fs/promises";
import path from "node:path";
import encoder from "@ffmpeg-installer/ffmpeg";
import probe from "@ffprobe-installer/ffprobe";
import { ensure, Problem } from "./db";

const run = promisify(execFile);
const limits = { windowsHide: true, maxBuffer: 160_000 };
const inputs = [
  "-v",
  "error",
  "-protocol_whitelist",
  "file",
  "-format_whitelist",
  "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm",
];
type Track = {
  codec_type: string;
  codec_name: string;
  width: number;
  height: number;
  duration?: string;
  disposition?: { attached_pic: number };
};
async function inspect(input: string) {
  const { stdout } = await run(
    process.env.FFPROBE_PATH || probe.path,
    [
      ...inputs,
      "-print_format",
      "json",
      "-show_streams",
      "-show_format",
      input,
    ],
    { ...limits, timeout: 8000 },
  );
  return JSON.parse(stdout) as {
    streams: Track[];
    format: { duration?: string };
  };
}

// Only short uploads are normalized in the intake route. Documentary renders stay on the worker.
export async function normalizeClip(bytes: Buffer, animation = false) {
  const dir = await mkdtemp(path.join(tmpdir(), "reel-clip-"));
  const input = path.join(dir, "original"),
    output = path.join(dir, "clip.mp4");
  try {
    await writeFile(input, bytes, { flag: "wx", mode: 0o600 });
    const info = await inspect(input);
    const first = info.streams.find((s) => s.codec_type === "video");
    const audio =
      !animation && info.streams.some((s) => s.codec_type === "audio");
    const duration = Number(first?.duration || info.format.duration || 0);
    ensure(
      first &&
        !first.disposition?.attached_pic &&
        first.width * first.height <= 8_900_000 &&
        first.width > 0 &&
        first.height > 0 &&
        ["h264", "hevc", "vp8", "vp9", "av1", "mpeg4"].includes(
          first.codec_name,
        ),
      "Use a video in MP4, MOV or WebM format, up to 4K.",
      422,
    );
    ensure(!(duration > 30.25), "Choose a clip up to 30 seconds.", 422);
    // Read the dimensions after autorotation. Never enlarge short phone or webcam recordings.
    const scale =
      "'min(iw,if(gt(ih,iw),720,1280))':'min(ih,if(gt(ih,iw),1280,720))'";
    // No user-controlled names, external playlists or URLs are passed to the decoder.
    await run(
      process.env.FFMPEG_PATH || encoder.path,
      [
        "-nostdin",
        ...inputs,
        "-filter_threads",
        "2",
        "-threads",
        "2",
        "-i",
        input,
        ...(!audio
          ? ["-f", "lavfi", "-t", "30.5", "-i", "anullsrc=r=48000:cl=stereo"]
          : []),
        "-map",
        "0:v:0",
        "-map",
        audio ? "0:a:0" : "1:a:0",
        "-sn",
        "-dn",
        "-vf",
        "fps=24,scale=" +
          scale +
          ":force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-c:v",
        "libx264",
        "-threads",
        "2",
        "-preset",
        "veryfast",
        "-crf",
        "22",
        "-pix_fmt",
        "yuv420p",
        "-maxrate",
        "2400k",
        "-bufsize",
        "4800k",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-ac",
        "2",
        "-ar",
        "48000",
        ...(!audio
          ? ["-shortest"]
          : ["-af", "highpass=f=60,alimiter=limit=0.9"]),
        "-t",
        animation ? "5" : "30.5",
        "-movflags",
        "+faststart",
        output,
      ],
      { ...limits, timeout: 30000 },
    );
    const result = await inspect(output);
    const video = result.streams.find((s) => s.codec_name === "h264");
    const seconds = Number(video?.duration);
    ensure(
      video &&
        result.streams.some((s) => s.codec_name === "aac") &&
        seconds >= 0.3 &&
        seconds <= 30.25,
      "Choose a clip up to 30 seconds.",
      422,
    );
    return {
      video: await readFile(output),
      seconds: Math.min(seconds, 30),
      hasAudio: audio,
    };
  } catch (e) {
    if (e instanceof Problem) throw e;
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      throw new Problem("Video processing is unavailable right now.", 503);
    throw new Problem("Couldn’t process that clip. Try a shorter MP4.", 422);
  } finally {
    await Promise.all([input, output].map((f) => unlink(f).catch(() => {})));
    await rmdir(dir).catch(() => {});
  }
}
