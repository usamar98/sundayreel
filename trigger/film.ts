import { auth, schedules, task } from "@trigger.dev/sdk";
import { context } from "@opentelemetry/api";
import { suppressTracing } from "@opentelemetry/core";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { workerIdentity as identity } from "../lib/worker-identity";
import { checkWorker } from "../worker/render";
import { encode, type Cut } from "../worker/encode";
import { append, empty } from "../lib/timeline";
import { recordDirector } from "../worker/director";
import { checkDirectorRecording } from "../worker/director-check";
import type { Reference } from "../lib/director-plan";

type Claim = {
  references?: Reference[];
  key: string;
  cut: Cut;
  inputs: Record<string, string>;
};
type Targets = { output: string; vtt: string; vertical?: string };

// Do not put signed storage URLs, family content or authorization headers in
// Trigger run parameters, recorded spans, errors, logs or return values.
function privateIO<T>(work: () => Promise<T>) {
  return context.with(suppressTracing(context.active()), work);
}

async function call<T>(
  operation: string,
  params: Record<string, unknown> = {},
) {
  const { token } = await auth.getOIDCToken({ audience: identity.audience });
  return privateIO(async () => {
    const result = await fetch(identity.audience, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      redirect: "error",
      signal: AbortSignal.timeout(operation==="director-signal" ? 115_000 : 60_000),
      body: JSON.stringify({ operation, ...params }),
    }).catch(() => {
      throw Error("Worker service unreachable");
    });
    if (!result.ok)
      throw Error("Worker " + operation + " failed (" + result.status + ")");
    return result.json() as Promise<T>;
  });
}

async function media(url: string | undefined, body?: Buffer, type?: string) {
  if (
    !url ||
    !/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\//.test(url)
  )
    throw Error("Invalid transfer");
  return privateIO(async () => {
    const r = await fetch(url, {
      method: body ? "PUT" : "GET",
      headers: body
        ? { "Content-Type": type!, "cache-control": "0", "x-upsert": "false" }
        : undefined,
      body: body ? new Uint8Array(body) : undefined,
      signal: AbortSignal.timeout(120_000),
      redirect: "error",
    });
    if (!r.ok) throw Error("Transfer failed");
    return Buffer.from(await r.arrayBuffer());
  });
}

export const renderFilm = task({
  id: identity.render,
  machine: "medium-2x",
  queue: { concurrencyLimit: 2 },
  retry: { maxAttempts: 1 },
  run: async () => {
    await checkWorker();
    const job = await call<Claim | null>("claim",{director:true});
    if (!job) return { state: "idle" };
    const { key, cut, inputs } = job;
    let targets: Targets | undefined;
    let stage = "download";
    let done = 0;
    // Renew the lease even while encoding a long scene or a vertical cut.
    const pulse = setInterval(() => {
      void call("progress", { key, done }).catch(() => {});
    }, 60_000);
    try {
      const bytes = await encode(
        tmpdir(),
        { ...cut, uploadLimit: 46_000_000 },
        {
          capture: async (file,seconds)=>{
            stage="director";
            if(!job.references?.length) throw Error("Missing references");
            await privateIO(()=>recordDirector(cut.draft,job.references!,seconds,file,
              signal=>call("director-signal",{key,signal})));
            stage="encoding";
          },
          load: async (id) => {
            stage = "download";
            const data = await media(inputs[id]);
            stage = "encoding";
            return data;
          },
          progress: async (n) => {
            done = n;
            stage = "progress";
            await call("progress", { key, done });
            stage = "encoding";
          },
          save: async (kind, data, type) => {
            stage = "upload";
            targets ??= await call<Targets>("targets", { key });
            await media(targets[kind], data, type);
          },
        },
      );
      stage = "commit";
      await call("complete", { key, bytes });
      return { state: "ready", height: cut.height, vertical: cut.vertical };
    } catch {
      await call("failed", { key }).catch(() => {});
      throw Error("Film job stopped during " + stage);
    } finally {
      clearInterval(pulse);
    }
  },
});

export const checkDirector = task({
  id:"scenes-verify-director", machine:"medium-2x", maxDuration:100,
  retry:{maxAttempts:1}, run: async()=>privateIO(()=>checkDirectorRecording()),
});

export const service = schedules.task({
  id: identity.poll,
  cron: { pattern: "*/5 * * * *", environments: ["PRODUCTION"] },
  machine: "small-1x",
  maxDuration: 100,
  retry: { maxAttempts: 1 },
  run: async () => {
    await checkWorker();
    const trigger = await auth
      .createTriggerPublicToken(identity.render, {
        expirationTime: "12m",
        multipleUse: true,
      })
      .catch(() => undefined);
    const { pending } = await call<{ pending: boolean }>("pulse", { trigger, director:true });
    if (pending) await renderFilm.trigger();
    return { online: true, autoStart: !!trigger, pending };
  },
});

// Manually invoked, fixed public photos and disposable signed objects only.
export const checkFilm = task({
  id: identity.check,
  machine: "medium-2x",
  retry: { maxAttempts: 1 },
  run: async () => {
    await checkWorker();
    let draft = empty();
    draft.name = "Family film";
    for (const [i, line] of [
      "The early mornings.",
      "The long way home.",
      "Thank you for the ride.",
    ].entries())
      draft = append(draft, String(i), line);
    draft.scenes[1].hold = 37;
    draft.scenes[2].hold = 38;
    let captions = false;
    const scratch = await call<{ key: string; urls: Targets }>("test-upload");
    const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
    let checksum = "";
    let bytes = 0;
    let stage = "encoding";
    try {
      bytes = await encode(
        tmpdir(),
        { draft, height: 1080, vertical: false, uploadLimit: 46_000_000 },
        {
          load: (id) => readFile("public/stills/" + id + ".webp"),
          progress: async () => {},
          save: async (kind, data, type) => {
            stage = kind + " upload";
            if (kind === "vtt")
              captions = data.toString().includes("00:01:30.000");
            if (kind === "output") checksum = hash(data);
            await media(scratch.urls[kind], data, type);
          },
        },
      );
      stage = "caption verification";
      if (!captions) throw Error();
      stage = "storage verification";
      const { url } = await call<{ url: string }>("test-verify", {
        key: scratch.key,
        bytes,
      });
      stage = "download verification";
      if (hash(await media(url)) !== checksum) throw Error();
    } catch {
      throw Error("Diagnostic failed during " + stage);
    } finally {
      await call("test-remove", { key: scratch.key });
    }
    // render() has verified resolution, every frame and both streams via ffprobe.
    return {
      storageVerified: true,
      removed: true,
      seconds: 90,
      height: 1080,
      fps: 24,
      video: "h264",
      audio: "aac",
      bytes,
      captions,
    };
  },
});
