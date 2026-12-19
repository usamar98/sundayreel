import sharp from "sharp";
import { z } from "zod";
import { ensure, reserve, token } from "./db";
import {
  directorAccess,
  directorCents,
  directorEnabled,
  directorModel,
} from "./film-ai";
import { update } from "./projects";
import { current } from "./render-jobs";
import { bucket, load, put, remove } from "./store";
import type { Project, Job } from "./model";

// The model supports nine simultaneous references. Keep the opening, closing
// and evenly spaced distinct photos in between. All scenes still get a beat.
export function references(j: Job) {
  const all = [...new Set(j.snapshot.scenes.map((s) => s.photo))];
  return all.length <= 9
    ? all
    : Array.from(
        { length: 9 },
        (_, i) => all[Math.round((i * (all.length - 1)) / 8)],
      );
}
export function checkDirector(p: Project, j: Job) {
  ensure(
    j.director &&
      j.kind === "proof" &&
      directorEnabled(j.director.seconds) &&
      directorAccess(p),
  );
}
export async function prepareReferences(
  p: Project,
  j: Job,
  remember: (ids: string[]) => Promise<void>,
) {
  checkDirector(p, j);
  const photos = references(j);
  const copies = photos.map(() => token());
  await remember(copies);
  try {
    for (let i = 0; i < photos.length; i += 3) {
      const results = await Promise.allSettled(
        photos.slice(i, i + 3).map(async (photo, n) => {
          ensure(
            p.assets.some(
              (a) =>
                a.id === photo &&
                !a.guest &&
                a.kind === "photo" &&
                (!a.restoration || a.restoration.approved),
            ),
          );
          const jpeg = await sharp(await load(photo), {
            limitInputPixels: 40_000_000,
          })
            .rotate()
            .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 92 })
            .toBuffer();
          await put(copies[i + n], jpeg, "image/jpeg");
        }),
      );
      ensure(results.every((r) => r.status === "fulfilled"));
    }
    const { data } = await bucket().createSignedUrls(copies, 600);
    return photos.map((photo, i) => {
      const url = data?.find((a) => a.path === copies[i])?.signedUrl;
      ensure(url);
      return { photo, url };
    });
  } catch (e) {
    await remove(copies).catch(() => {});
    throw e;
  }
}

export const bridgeInput = z.discriminatedUnion("path", [
  z.object({ path: z.literal("ice") }).strict(),
  z
    .object({
      path: z.literal("session"),
      sdp: z.string().min(8).max(38000).startsWith("v=0"),
    })
    .strict(),
  z
    .object({
      path: z.literal("heartbeat"),
      session: z.string().min(1).max(512),
    })
    .strict(),
]);
type Signal = z.infer<typeof bridgeInput>;

// The only billable call in the bridge is the single SDP exchange. Never
// accept a URL, model, key, duration, reference or HTTP header from a client.
export async function signalDirector(
  p: Project,
  key: string,
  message: Signal,
  session?: string,
) {
  const j = current(p, key);
  checkDirector(p, j);
  const seconds = j.director!.seconds;
  if (message.path === "session") {
    await update(p.id, (v) => {
      const job = current(v, key);
      checkDirector(v, job);
      ensure(!job.director!.started);
      job.director!.started = Date.now();
    });
    await reserve(directorCents(seconds));
  } else if (message.path === "heartbeat") {
    ensure(
      session &&
        message.session === session &&
        j.director?.started &&
        Date.now() - j.director.started < (seconds + 180) * 1000,
    );
  } else ensure(!j.director!.started);
  return bridgeRequest(message);
}

export async function bridgeRequest(message: Signal) {
  const path =
    message.path === "heartbeat" ? "session/heartbeat" : message.path;
  const input =
    message.path === "heartbeat"
      ? { session_id: message.session }
      : message.path === "session"
        ? { app_id: directorModel, type: "offer", sdp: message.sdp }
        : { app_id: directorModel };
  const secret = process.env.FAL_KEY?.trim();
  ensure(secret);
  const r = await fetch("https://wma.fal.run/" + path, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(message.path === "session" ? 100_000 : 3800),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Key " + secret,
      "X-Fal-Store-IO": "0",
      "X-Fal-No-Retry": "1",
    },
    body: JSON.stringify(input),
  });
  ensure(r.ok);
  const result = await r.json();
  if (message.path === "session")
    return z
      .object({
        sdp: z.string().max(48000),
        type: z.literal("answer"),
        session_id: z.string().min(1).max(512),
      })
      .parse(result);
  if (message.path === "ice")
    return z.object({ ice_servers: z.array(z.unknown()) }).parse(result);
  return result;
}
