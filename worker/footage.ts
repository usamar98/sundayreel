import { spawn } from "node:child_process";
import encoder from "@ffmpeg-installer/ffmpeg";
import { ImageData } from "@napi-rs/canvas";

// Decode a normalized derivative with backpressure. Only one RGBA frame is
// assembled at a time, even when producing a several-minute Legacy cut.
export async function* footage(
  file: string,
  width: number,
  height: number,
  seconds: number,
  signal?: AbortSignal,
  cover = false,
) {
  const dimensions = width + ":" + height;
  const child = spawn(
    process.env.FFMPEG_PATH || encoder.path,
    [
      "-nostdin",
      "-v",
      "error",
      "-threads",
      "2",
      "-protocol_whitelist",
      "file,pipe",
      "-i",
      file,
      "-t",
      String(seconds),
      "-an",
      "-vf",
      cover ? "setpts=PTS-STARTPTS,fps=24,scale="+dimensions+":force_original_aspect_ratio=increase,crop="+dimensions :
      "fps=24,scale=" +
        dimensions +
        ":force_original_aspect_ratio=decrease,pad=" +
        dimensions +
        ":(ow-iw)/2:(oh-ih)/2:color=0x19140f",
      "-pix_fmt",
      "rgba",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { windowsHide: true, signal, timeout: cover ? 800000 : 180000 },
  );
  let failed = false;
  const exit = new Promise<void>((resolve) => {
    child.on("error", () => {
      failed = true;
      resolve();
    });
    child.on("close", (code) => {
      if (code !== 0) failed = true;
      resolve();
    });
  });
  child.stderr.resume();
  const pixels = new Uint8ClampedArray(width * height * 4);
  let offset = 0,
    count = 0;
  try {
    for await (const part of child.stdout) {
      let skip = 0;
      while (skip < part.length) {
        const n = Math.min(part.length - skip, pixels.length - offset);
        pixels.set(part.subarray(skip, skip + n), offset);
        offset += n;
        skip += n;
        if (offset === pixels.length) {
          yield new ImageData(pixels, width, height);
          offset = 0;
          count++;
        }
      }
    }
    await exit;
    if (failed || !count || offset) throw Error("Cannot decode scene clip.");
  } finally {
    if (child.exitCode === null) child.kill();
    await exit;
  }
}
