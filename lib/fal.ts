import { z } from "zod";
import { cloud, ensure, Problem } from "./db";
import { freeWorkerMode } from "./hosted-policy";
import { motionModels, motionOptions, paidFal, type MotionModel } from "./film-ai";

export const falModels = {
  story: "openrouter/router",
  read: "openrouter/router/vision",
  transcribe: "fal-ai/elevenlabs/speech-to-text/scribe-v2",
  narrate: "fal-ai/elevenlabs/tts/eleven-v3",
  colorize: "bria/fibo-edit/colorize",
} as const;

export function falEnabled() {
  return (
    cloud && !freeWorkerMode() && process.env.ENABLE_AI === "1" && !!process.env.FAL_KEY?.trim()
  );
}
export function motionEnabled() {
  return motionOptions().length > 0;
}
const unavailable = "The AI service is unavailable. Your original is safe.";
const jsonLimit = 1024 * 1024;
export const dataUri = (bytes: Buffer, mime: string) =>
  "data:" + mime + ";base64," + bytes.toString("base64");

async function limited(res: Response, max: number) {
  ensure(
    res.ok && res.body && Number(res.headers.get("content-length") ?? 0) <= max,
    unavailable,
    503,
  );
  const reader = res.body.getReader();
  const parts: Buffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      ensure(size <= max, unavailable, 503);
      parts.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  ensure(size, unavailable, 503);
  return Buffer.concat(parts);
}

export class FalError extends Problem {
  constructor(public retryable: boolean) {
    super(unavailable, 503);
  }
}

// Only server-defined destinations get an API key. Never follow provider
// redirects, use client-supplied model paths or log requests and results.
async function request(url: string, body?: object, timeout = 30000) {
  if (freeWorkerMode()) {
    // The paid film switch cannot enable story, vision or transcript calls.
    const mediaEndpoint =
      url === "https://fal.run/" + falModels.narrate ||
      url === "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3" ||
      Object.values(motionModels).some(({ path }) =>
        url === "https://queue.fal.run/" + path ||
        url.startsWith("https://queue.fal.run/" + path.split("/").slice(0, 2).join("/") + "/requests/"));
    ensure(paidFal() && mediaEndpoint, unavailable, 503);
  }
  const key = process.env.FAL_KEY?.trim();
  ensure(key, unavailable, 503);
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Key " + key,
        "Content-Type": "application/json",
        "X-Fal-Store-IO": "0",
        "X-Fal-No-Retry": "1",
        "X-Fal-Object-Lifecycle-Preference": JSON.stringify({
          expiration_duration_seconds: 3600,
          initial_acl: { default: "forbid", rules: [] },
        }),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new FalError(res.status === 429 || res.status >= 500);
    return JSON.parse((await limited(res, jsonLimit)).toString()) as unknown;
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new FalError(true);
  }
}

export async function runFal(
  name: keyof typeof falModels,
  input: object,
) {
  return request("https://fal.run/" + falModels[name], input);
}

const file = z.object({ url: z.string().max(4096) });
export async function falMedia(
  result: unknown,
  key: "video" | "image" | "audio",
  max: number,
) {
  const parsed = z.object({ [key]: file }).safeParse(result);
  ensure(parsed.success, unavailable, 503);
  const url = new URL(parsed.data[key].url);
  ensure(
    url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === "fal.media" || url.hostname.endsWith(".fal.media")),
    unavailable,
    503,
  );
  const headers: Record<string, string> = {};
  if (url.hostname === "v3b.fal.media") {
    const auth = z
      .object({ token: z.string().min(1) })
      .parse(
        await request(
          "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3",
          {},
          5500,
        ),
      );
    headers.Authorization = "Bearer " + auth.token;
  }
  try {
    const media = await fetch(url, {
      headers,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!media.ok)
      throw new FalError(media.status === 429 || media.status >= 500);
    return await limited(media, max);
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new FalError(true);
  }
}

const response = z.object({
  output: z.string().trim().min(1),
  partial: z.literal(false).optional(),
  error: z.string().max(0).nullish(),
  usage: z
    .object({
      total_tokens: z.number().nonnegative().optional(),
      cost: z.number().nonnegative().optional(),
    })
    .nullish(),
});
export async function falText(
  instructions: string,
  prompt: string,
  tokens: number,
  image?: string,
) {
  const data = await runFal(image ? "read" : "story", {
    model:
      process.env.FAL_STORY_MODEL?.trim() || "google/gemini-3.1-flash-lite",
    system_prompt: instructions,
    prompt,
    max_tokens: tokens,
    temperature: 0.1,
    enable_web_search: false,
    enable_safety_checker: true,
    ...(image ? { image_urls: [image] } : {}),
  });
  return response.parse(data);
}
export function exactJson<T>(text: string, schema: z.ZodType<T>) {
  return schema.parse(
    JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/gi, "")),
  );
}
// Multilingual stock voices. Keep provider IDs on the server and never
// accept a model, custom voice or reference recording from the browser.
export function stockVoice(language: "en" | "de", voice: "female" | "male") {
  const override =
    language === "de"
      ? voice === "male"
        ? process.env.FAL_VOICE_DE_MALE
        : process.env.FAL_VOICE_DE_FEMALE
      : voice === "male"
        ? process.env.FAL_VOICE_EN_MALE
        : process.env.FAL_VOICE_EN_FEMALE;
  return (
    override?.trim() ||
    (voice === "male" ? "gOupLcAkjEnguROwi4oS" : "WQP7cQUF5aAS6Axh5yaa")
  );
}
export async function falVoice(
  line: string,
  language: "en" | "de",
  voice: "female" | "male" = "female",
) {
  const res = await runFal("narrate", {
    text: line,
    voice: stockVoice(language, voice),
    language_code: language,
    enable_safety_checker: true,
    stability: 0.5,
    output_format: "mp3_44100_128",
  });
  return falMedia(res, "audio", 4 * 1024 * 1024);
}
export async function falTranscript(audio: string, language: "en" | "de") {
  const res = await runFal("transcribe", {
    audio_url: audio,
    language_code: language === "en" ? "eng" : "deu",
    diarize: false,
    tag_audio_events: false,
  });
  return z.object({ text: z.string() }).parse(res).text;
}

const requestId = z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/);
export async function submitMotion(image: string, model: Exclude<MotionModel, "longcat">) {
  const instruction =
    "One continuous, quiet family documentary shot. Begin with the exact photo. Preserve identities, ages, clothing, expressions, light and surroundings. Keep mouths still. No dialogue, music, new people, text, gestures, cuts or invented events. If no people are present use subtle ambient movement only.";
  const res = await request(
    "https://queue.fal.run/" + motionModels[model].path,
    {
      image_url: image,
      duration: 5,
      ...(model === "minimax" ? {
        prompt: instruction + " A gentle, almost imperceptible push in. Natural breathing and a single soft blink. Keep hands and pose steady.",
        resolution: "768P",
        enable_safety_checker: true,
        prompt_expansion_mode: "disabled",
      } : {
        prompt: instruction + " A candid home movie. Hold the framing, let a tiny shift of gaze or breath pass naturally, then settle back into the original expression.",
        resolution: "720p",
      }),
    },
    25000,
  );
  return z.object({ request_id: requestId }).parse(res).request_id;
}

export async function pollMotion(id: string, model: MotionModel) {
  // fal queue paths include only owner/app. Never follow a returned URL with our key.
  const path =
    "https://queue.fal.run/" + motionModels[model].path.split("/").slice(0, 2).join("/") + "/requests/" +
    requestId.parse(id);
  const info = z
    .object({ status: z.enum(["IN_QUEUE", "IN_PROGRESS", "COMPLETED"]) })
    .parse(await request(path + "/status", undefined, 9000));
  if (info.status !== "COMPLETED") return;
  const result = await request(path, undefined, 12000);
  return falMedia(result, "video", 20 * 1024 * 1024);
}
