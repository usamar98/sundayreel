import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { local, Problem } from "./db";

export const localNarrator =
  local &&
  process.env.LOCAL_NARRATOR !== "0" &&
  [
    ".private/speech/kokoro_onnx/__init__.py",
    ".private/voices-v1.0.bin",
    ".private/kokoro-v1.0.int8.onnx",
    "scripts/narrate.py",
  ].every((file) => existsSync(file));

let busy = false;
export async function speakHere(line: string) {
  if (!localNarrator || !line.trim() || line.length > 160)
    throw new Problem("Add a line and check the local narrator.", 422);
  if (busy)
    throw new Problem(
      "Another line is being read. Try again in a moment.",
      429,
    );
  busy = true;
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      const fail = () =>
        reject(
          new Problem(
            "Local narration failed. Check the speech files or keep your own recording.",
            503,
          ),
        );
      const child = execFile(
        process.platform === "win32" ? "python" : "python3",
        ["-I", "scripts/narrate.py"],
        {
          encoding: "buffer",
          windowsHide: true,
          timeout: 45000,
          maxBuffer: 3100000,
        },
        (err, bytes) =>
          err || bytes.toString("ascii", 0, 4) !== "RIFF"
            ? fail()
            : resolve(bytes),
      );
      child.stdin?.once("error", fail);
      child.stdin?.end(line, "utf8");
    });
  } finally {
    busy = false;
  }
}
