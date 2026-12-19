import { expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import encoder from "@ffmpeg-installer/ffmpeg";
import type { Project, Session } from "../lib/model";
import { local, digest, get } from "../lib/db";
import { prepareReading } from "../lib/narration";

// Opt-in test harness for a loopback app and the same isolated SQLite vault.
// No provider key, account or test switch is needed in the application.
export async function attachVoiceFixture(page: Page, baseURL: string) {
  if (
    !local ||
    new URL(baseURL).hostname !== "127.0.0.1" ||
    !/^tmp[\\/]voice-[a-z0-9-]+$/.test(process.env.REEL_DATA ?? "")
  )
    throw Error("Use a separate tmp/voice-* directory for this test.");
  const calls: { language_code: string; voice: string }[] = [];
  const mp3 = execFileSync(
    encoder.path,
    [
      "-nostdin",
      "-v",
      "error",
      "-i",
      "worker/assets/the-long-way-home/1.wav",
      "-b:a",
      "128k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    { windowsHide: true },
  );
  await page.route(/\/api\/(state|save|keep|undo)$/, async (route) => {
    const res = await route.fetch();
    if (!res.ok()) return route.fulfill({ response: res });
    const state = await res.json();
    expect(state.local).toBe(true);
    return route.fulfill({
      response: res,
      json: { ...state, ai: true, narrator: true, filmVoice: true },
    });
  });
  await page.route("**/api/narration", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.permission).toBe(true);
    const cookie = (await page.context().cookies()).find(
      (c) => c.name === "reel-owner",
    );
    const session = await get<Session>("session", digest(cookie!.value));
    const p = await get<Project>("project", session!.pid);
    expect(p?.id === route.request().headers()["x-reel-project"]).toBe(true);
    const original = globalThis.fetch;
    const oldKey = process.env.FAL_KEY;
    try {
      process.env.FAL_KEY = "fixture";
      globalThis.fetch = async (url, init) => {
        if (String(url).endsWith("/tts/eleven-v3")) {
          calls.push(JSON.parse(String(init?.body)));
          return Response.json({
            audio: { url: "https://v3.fal.media/files/fixture.mp3" },
          });
        }
        if (String(url) === "https://v3.fal.media/files/fixture.mp3")
          return new Response(new Uint8Array(mp3));
        throw Error("Unexpected provider request.");
      };
      await prepareReading(p!, session!, body, true);
    } finally {
      globalThis.fetch = original;
      if (oldKey === undefined) delete process.env.FAL_KEY;
      else process.env.FAL_KEY = oldKey;
    }
    // Use the real route for authentication, revision matching and retrieval
    // from the private cache populated above.
    await route.continue();
  });
  return calls;
}
