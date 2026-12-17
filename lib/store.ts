import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { parseBuffer } from "music-metadata";
import { cloud, ensure, local, root, Problem } from "./db";
import type { Asset } from "./timeline";
import { limits } from "./catalog";
export function supa(auth = false) {
  const key = auth
    ? process.env.SUPABASE_PUBLISHABLE_KEY
    : process.env.SUPABASE_SECRET_KEY;
  ensure(
    cloud && key && process.env.SUPABASE_URL,
    "Private storage and email are unavailable.",
    503,
  );
  return createClient(process.env.SUPABASE_URL, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
export const bucket = () => supa().storage.from("family-media");
export function disk(key: string) {
  ensure(local && /^[a-zA-Z0-9_-]{20,80}$/.test(key));
  return path.join(root, "vault", key);
}
export async function put(key: string, b: Buffer, contentType: string) {
  if (cloud) {
    const { error } = await bucket().upload(key, b, {
      contentType,
      cacheControl: "0",
      upsert: false,
    });
    ensure(!error, "Could not save the file.", 503);
  } else {
    await mkdir(path.join(root, "vault"), { recursive: true });
    await writeFile(disk(key), b, { flag: "wx" });
  }
}
export async function load(key: string) {
  if (!cloud) return readFile(disk(key));
  const { data, error } = await bucket().download(key);
  ensure(data && !error, "File missing. Please try the upload again.", 404);
  return Buffer.from(await data.arrayBuffer());
}
export async function remove(keys: string[]) {
  if (!keys.length) return;
  if (cloud) {
    const { error } = await bucket().remove(keys);
    ensure(!error, "Deletion will retry.", 503);
    return;
  }
  for (const k of keys)
    await unlink(disk(k)).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
}
export async function processAsset(
  key: string,
  id: string,
  size: number,
  guest: boolean,
  clip = false,
): Promise<Asset> {
  const bytes = await load(key);
  ensure(
    bytes.length === size && size <= limits.maxBytes,
    "File size mismatch. Maximum 20 MB.",
    422,
  );
  const type = await fileTypeFromBuffer(bytes);
  ensure(type, "Use a JPG, PNG, WebP, HEIC or a short audio recording.", 422);
  try {
    if (clip) {
      ensure(
        ["mp4", "m4v", "mov", "webm"].includes(type.ext),
        "Use a video in MP4, MOV or WebM format, up to 4K.",
        422,
      );
      const { normalizeClip } = await import("./clip-media");
      const { video, seconds, hasAudio } = await normalizeClip(bytes);
      await put(id, video, "video/mp4");
      return {
        id,
        original: key,
        kind: "video",
        hasAudio,
        seconds,
        format: "video/mp4",
        guest,
      };
    }
    if (["jpg", "png", "webp", "heic", "heif"].includes(type.ext)) {
      let input: Buffer = bytes;
      if (type.ext === "heic" || type.ext === "heif") {
        const convert = (await import("heic-convert")).default;
        input = Buffer.from(
          await convert({ buffer: bytes, format: "JPEG", quality: 0.95 }),
        );
      }
      const b = await sharp(input, {
        limitInputPixels: 52000000,
        failOn: "error",
      })
        .rotate()
        .resize(2560, 2560, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 92 })
        .toBuffer();
      await put(id, b, "image/jpeg");
      return {
        id,
        original: key,
        kind: "photo",
        seconds: 0,
        format: "image/jpeg",
        guest,
      };
    }
    ensure(
      [
        "wav",
        "mp3",
        "ogg",
        "opus",
        "webm",
        "m4a",
        "mp4",
        "aac",
        "flac",
        "oga",
      ].includes(type.ext),
      "Unsupported recording. Use MP3, WAV, WebM or M4A.",
      422,
    );
    const data = await parseBuffer(
      bytes,
      { mimeType: type.mime },
      { duration: true, skipCovers: true },
    );
    const seconds = data.format.duration;
    ensure(
      !data.format.trackInfo?.some((track) => !!track.video),
      "Please use Upload video for clips.",
      422,
    );
    ensure(
      seconds &&
        seconds >= 0.1 &&
        seconds <= limits.maxAudio + 0.2 &&
        data.format.numberOfChannels,
      "Record up to 60 seconds or trim your audio first.",
      422,
    );
    const format = type.mime.replace("video/", "audio/");
    await put(id, bytes, format);
    return {
      id,
      original: key,
      kind: "audio",
      seconds: Math.min(seconds, 60),
      format,
      guest,
    };
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new Problem(
      "That file couldn’t be read. Try a smaller JPEG or a WAV recording.",
      422,
    );
  }
}
