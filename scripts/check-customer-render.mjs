// Manual smoke test. Uses a new browser context and only public fixture media.
// --live uses production compute, so it requires the free worker to be active.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import ffprobe from "@ffprobe-installer/ffprobe";

const live = process.argv.includes("--live");
const baseURL = live
  ? "https://www.scenesofus.com"
  : process.env.BASE || "http://127.0.0.1:3210";
assert(live || /^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL));
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({
  baseURL,
  locale: "en-US",
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const page = await ctx.newPage();
page.setDefaultTimeout(60000);
const stranger = await browser.newContext({ baseURL });
let project;
let step = "initialization";
const button = (name) => page.getByRole("button", { name, exact: true });
const call = async (action, data = {}) => {
  const response = await ctx.request.post("/api/" + action, {
    data,
    headers: { origin: baseURL, "X-Reel-Project": project },
    maxRedirects: 0,
    timeout: 45000,
  });
  assert.equal(response.status(), 200, action + " " + response.status());
  return response.json();
};

async function checkFilm(kind, seconds) {
  step = kind + " request";
  const full = kind === "proof";
  const accepted = page.waitForResponse(baseURL + "/api/preview");
  await button(full ? "Watch full storyboard" : "Preview my film free").click();
  const response = await accepted;
  assert.equal(response.status(), 200);
  const { id } = await response.json();
  step = kind + " duplicate check";
  const current = await call("state");
  const repeat = await call("preview", { full, revision: current.revision });
  assert.equal(repeat.id, id);
  console.log(kind, "accepted, duplicate reused same job");
  step = kind + " rendering";
  let job;
  let state;
  const until = Date.now() + 420000;
  while (Date.now() < until) {
    const p = await call("state");
    const jobs = p.jobs.filter((j) => j.kind === kind);
    assert.equal(jobs.length, 1);
    job = jobs[0];
    assert.equal(job.id, id);
    if (state !== job.status) console.log(kind, job.status);
    state = job.status;
    assert(!["cancelled", "failed"].includes(state));
    if (state === "ready") break;
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  assert.equal(state, "ready");
  step = kind + " private download";
  const url = (key) => "/api/media?id=" + encodeURIComponent(key);
  assert.equal(
    (await stranger.request.get(url(job.output), { maxRedirects: 0 })).status(),
    404,
  );
  const mp4 = await ctx.request.get(url(job.output));
  assert.equal(mp4.status(), 200);
  const content = await mp4.body();
  step = kind + " media validation";
  const { streams } = JSON.parse(
    execFileSync(
      ffprobe.path,
      [
        "-v",
        "error",
        "-count_frames",
        "-show_entries",
        "stream=codec_name,height,duration,nb_read_frames",
        "-of",
        "json",
        "pipe:0",
      ],
      { input: content, windowsHide: true, timeout: 30000 },
    ),
  );
  const video = streams.find((s) => s.codec_name === "h264");
  assert.equal(video.height, 360);
  assert.equal(Number(video.nb_read_frames), seconds * 24);
  assert(Math.abs(Number(video.duration) - seconds) < 0.15);
  assert(streams.some((s) => s.codec_name === "aac"));
  step = kind + " captions";
  const vtt = await ctx.request.get(url(job.vtt));
  assert.equal(vtt.status(), 200);
  assert((await vtt.text()).includes(full ? "00:00:30.000" : "00:00:15.000"));
  console.log(
    kind,
    seconds,
    "seconds, 360p H.264 + AAC, timed captions, bytes",
    content.length,
  );
  step = kind + " playback";
  const player = page.locator("video").first();
  await player.waitFor({ state: "visible" });
  await player.evaluate(async (el) => {
    el.muted = true;
    await el.play();
  });
  await expect
    .poll(() => player.evaluate((el) => el.currentTime))
    .toBeGreaterThan(0);
  await player.evaluate((el) => el.pause());
  console.log(kind, "browser playback and private access verified");
}

try {
  if (live) {
    const status = await (await ctx.request.get("/api/worker")).json();
    assert(status.available && status.customers && status.freeMode);
  }
  step = "fresh guest";
  const created = page.waitForResponse(baseURL + "/api/state");
  await page.goto("/studio?edition=short", { waitUntil: "domcontentloaded" });
  const p = await (await created).json();
  assert(
    p.id &&
      !p.revision &&
      !p.email &&
      !p.adminTest &&
      !p.demo &&
      !p.orders.length &&
      !p.assets.length,
  );
  project = p.id;
  assert.equal(p.previewService, "ready");
  assert.equal(p.ai, false);
  assert.equal(p.motionEnabled, false);
  if (live) {
    assert.equal(p.filmVoice, false);
    assert.equal(p.director, false);
    const forbidden = await ctx.request.post("/api/director", {
      headers: { origin: baseURL, "X-Reel-Project": project },
      data: { permission: true, revision: p.revision },
    });
    assert.equal(forbidden.status(), 403);
    console.log("guest cannot queue paid Director");
    assert.equal(p.narrator, false);
    assert.deepEqual(p.motionModels, []);
  }
  step = "guest upload";
  await page.getByLabel("Who is the film for?").fill("Dad");
  await page.getByText("I’m 18", { exact: false }).click();
  const upload = page.locator("input[type=file]").first();
  await upload.setInputFiles("public/stills/0.webp");
  await page.getByAltText("Your opening").waitFor({timeout: 145000});
  const memory =
    "Our paper ticket was still in your glovebox. " + randomUUID().slice(0, 6);
  await page.locator("textarea").first().fill(memory);
  await checkFilm("opening", 15);
  step = "keep opening";
  await button("Keep this opening").click();
  await page.getByText("Your storyboard", { exact: false }).first().waitFor();
  step = "storyboard";
  await upload.setInputFiles(
    [1, 2, 3, 4].map((i) => "public/stills/" + i + ".webp"),
  );
  await expect(page.locator(".thumb")).toHaveCount(5, { timeout: 220000 });
  await page.getByRole("button", { name: /Fit unlocked scenes to/ }).click();
  await page.locator(".thumb").first().click();
  await button("Approve scene").click();
  for (const line of [
    "We knew the way home.",
    "You made one more turn by the river.",
    "It gave us time for one more song.",
    "Thank you for taking the long way home.",
  ]) {
    await page.getByLabel("Scene words").fill(line);
    await button("Approve scene").click();
  }
  await checkFilm("proof", 30);
  step = "no checkout";
  const end = await call("state");
  assert(!end.email && !end.orders.length && end.jobs.length === 2);
  assert.equal(end.draft.scenes[0].line, memory);
  console.log("Guest test complete. No order created.");
} catch (error) {
  // Never log a cookie, signed URL, private state, or Playwright call log.
  console.error(
    "Guest smoke failed at",
    step,
    error.name,
    Number.isInteger(error.actual) ? error.actual : "",
  );
  process.exitCode = 1;
} finally {
  if (project) {
    try {
      await page.close();
      await call("delete", { confirm: true });
      console.log("Disposable project deleted.");
    } catch {
      console.error("Could not confirm disposable project deletion.");
      process.exitCode = 1;
    }
  }
  await browser.close();
}
