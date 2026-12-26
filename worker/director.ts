import type { Page } from "playwright";
import { appendFile, readFile } from "node:fs/promises";
import {
  directorPlan,
  directorModel,
  type Reference,
} from "../lib/director-plan";
import type { Draft } from "../lib/timeline";
import { directorDurations } from "../lib/pricing";
import type { Recording } from "./director-page";

type Signal = (body: object) => Promise<unknown>;
export async function recordPage(
  page: Page,
  bundle: string,
  input: Recording,
  destination: string,
  relay: Signal,
) {
  let size = 0;
  await page.exposeFunction("storePart", async (part: string) => {
    const data = Buffer.from(part, "base64");
    size += data.length;
    if (size > 160_000_000) throw Error("Recording limit");
    await appendFile(destination, data, { mode: 0o600 });
  });
  await page.exposeFunction("sendSignal", relay);
  await page.addScriptTag({ content: bundle });
  await page.evaluate((input) => window.captureDirector(input), input);
  if (size < 4096) throw Error("Empty capture");
}

export async function recordDirector(
  d: Draft,
  refs: Reference[],
  seconds: number,
  destination: string,
  relay: Signal,
) {
  if (!directorDurations.has(seconds)) throw Error("Invalid runtime");
  const input = {
    model: directorModel,
    config: directorPlan(d, refs, seconds),
    seconds,
  };
  const bundle = await readFile("worker/assets/director-client.js", "utf8");
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--disable-dev-shm-usage",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const deadline = setTimeout(
    () => void browser.close().catch(() => {}),
    (seconds + 160) * 1000,
  );
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    await page.route("**/*", (r) => r.abort());
    await recordPage(page, bundle, input, destination, relay);
  } finally {
    clearTimeout(deadline);
    await browser.close();
  }
}
