import {
  test,
  expect,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { readFile } from "node:fs/promises";
import { append } from "../lib/timeline";
import { get, local, set, token } from "../lib/db";
import { put } from "../lib/store";
import { newOrder, purge, settle } from "../lib/projects";
import type { Project, Studio } from "../lib/model";

const base = process.env.BASE || "http://127.0.0.1:3210";
test.use({ actionTimeout: 30000, navigationTimeout: 60000 });
test.skip(
  !local || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base),
  "Isolated local fixtures only.",
);
const post = (request: APIRequestContext, action: string, data: object = {}) =>
  request.post("/api/" + action, { headers: { origin: base }, data });
async function call(
  request: APIRequestContext,
  action: string,
  data: object = {},
) {
  const r = await post(request, action, data);
  expect(r.status(), action).toBe(200);
  return r.json();
}
async function start(owner: APIRequestContext) {
  const p: Studio = await call(owner, "state");
  const bytes = await readFile("public/stills/3.webp");
  const { id } = await call(owner, "ticket", {
    bytes: bytes.length,
    rights: true,
  });
  const res = await owner.put("/api/upload", {
    headers: { origin: base, "X-Upload": id },
    data: bytes,
  });
  expect(res.ok()).toBe(true);
  const asset = await call(owner, "complete", { id });
  const draft = append(
    { ...p.draft, name: "Jo" },
    asset.id,
    "The treehouse came first.",
  );
  await call(owner, "save", { revision: 0, draft });
  await call(owner, "played");
  await call(owner, "keep");
  return p;
}
function note() {
  const b = Buffer.alloc(48044);
  b.write("RIFF");
  b.writeUInt32LE(48036, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(24000, 24);
  b.writeUInt32LE(48000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(48000, 40);
  for (let i = 0; i < 24000; i++)
    b.writeInt16LE(Math.round(Math.sin(i / 9) * 800), 44 + i * 2);
  return { name: "chime.wav", mimeType: "audio/wav", buffer: b };
}
async function sizeCheck(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth <= innerWidth))
    .toBe(true);
}
// Development-only hot reload can interrupt a live recording during concurrent edits.
const stable = (p: Page) => p.routeWebSocket(/\/_next\/webpack-hmr/, () => {});

test("A guest can claim a chapter, send a voice note, optionally help pay and never browse another submission", async ({
  browser,
  page,
}) => {
  const p = await start(page.request),
    guest = await browser.newPage({ viewport: { width: 320, height: 760 } }),
    other = await browser.newPage();
  try {
    await Promise.all([page, guest, other].map(stable));
    await page.goto("/studio");
    await page.getByText(/Invite family \(optional\)/).click();
    await page.getByLabel("Ask one question").fill("What did we build?");
    await page.getByLabel(/Request chapters/).fill("First summer\nLast winter");
    await page.getByLabel(/Organizer deadline/).fill("2020-01-10T12:00");
    if (p.fundingEnabled) await page.getByText(/Allow optional group/).click();
    await page
      .getByRole("button", { name: "Create contribution link" })
      .click();
    const link = await page
      .getByLabel("Private link", { exact: true })
      .inputValue();
    await guest.goto(link);
    await guest.getByLabel("Chapter (optional)").selectOption("First summer");
    await guest.getByText("Claim chapter").click();
    await expect(guest.getByText(/Release chapter/)).toBeVisible();
    await sizeCheck(guest);
    await other.goto(link);
    await expect(other.getByLabel("Chapter (optional)")).toBeVisible();
    await expect(other.locator('option[value="First summer"]')).toBeDisabled();
    const double = await post(other.request, "claim", {
      scope: "invite",
      chapter: "First summer",
    });
    expect(double.status()).toBe(409);
    if (p.fundingEnabled) {
      test
        .info()
        .annotations.push({
          type: "sandbox",
          description: "Group gifting enabled",
        });
      await guest.getByText(/Contribute to this gift/).click();
      await guest.getByLabel("Amount (USD)").fill("12.50");
      await guest.getByText("Reserve test contribution").click();
      await guest.getByText("Confirm test contribution").click();
      await expect(guest.getByText("Refund test contribution")).toBeVisible();
      await call(guest.request, "fund", { scope: "invite", choice: "confirm" });
      expect((await call(page.request, "state")).funded).toBe(1250);
      await guest.getByText("Refund test contribution").click();
      await expect(guest.getByText("Refunded", { exact: true })).toBeVisible();
      expect((await call(page.request, "state")).funded).toBe(0);
    }
    await guest.getByText(/I’m 18/).click();
    await guest.getByLabel("Your memory").fill("The blue treehouse roof.");
    await guest.getByLabel("Upload audio").setInputFiles(note());
    await guest.getByLabel("Language").selectOption("de-AT");
    await expect(guest.getByLabel("Deine Erinnerung")).toHaveValue(
      "The blue treehouse roof.",
    );
    await expect(guest.getByText(/Kapitel freigeben/)).toBeVisible();
    await sizeCheck(guest);
    await guest.screenshot({
      path: "docs/qa/contribution-de-320.png",
      fullPage: true,
    });
    await guest.getByLabel("Sprache").selectOption("en-CA");
    await guest.getByText("Send to organizer").click();
    await expect(guest.getByText(/Sent for the organizer/)).toBeVisible();
    const state: Studio = await call(page.request, "state");
    expect(state.queue).toHaveLength(1);
    expect(state.queue[0].chapter).toBe("First summer");
    expect(state.queue[0].late).toBe(true);
    const view = await call(other.request, "view", { scope: "invite" });
    expect(JSON.stringify(view)).not.toContain("treehouse");
    const voice = state.queue[0].voice!;
    expect((await other.request.get("/api/media?id=" + voice)).status()).toBe(
      404,
    );
    expect(
      (
        await post(other.request, "contribute", {
          scope: "invite",
          rights: true,
          voice,
        })
      ).status(),
    ).toBe(403);
    await page.getByText("Check for messages").click();
    await expect(page.getByText("The blue treehouse roof.")).toBeVisible();
    await expect(page.getByText("Still missing")).toBeVisible();
    await page.getByText("Approve and add scene").click();
    await expect(page.locator(".thumb")).toHaveCount(2);
    await expect(page.getByText("Saved privately")).toBeVisible();
    const saved: Studio = await call(page.request, "state");
    expect(saved.draft.scenes[1].voice).toBe(voice);
    await call(page.request, "revoke", { kind: "invite" });
    expect(
      (await post(guest.request, "view", { scope: "invite" })).status(),
    ).toBe(403);
  } finally {
    await guest.close();
    await other.close();
    await purge(p.id);
  }
});

test("Seeded delivery fixture checks explicit video consent, private epilogue and erasure without an actual camera", async ({
  page,
  browser,
}) => {
  const initial = await start(page.request);
  const recipient = await browser.newPage({
    viewport: { width: 375, height: 812 },
  });
  try {
    await stable(recipient);
    // The buyer spec verifies actual checkout and render. This scoped fixture tests post-delivery controls only.
    const p = (await get<Project>("project", initial.id))!;
    p.draft.scenes[0].approved = true;
    const order = newOrder(p);
    order.terms!.replies = true;
    order.terms!.book = true;
    settle(p, order.id, "paid", order.amount, order.currency!);
    const job = p.jobs[0];
    job.status = "ready";
    job.output = token();
    await put(job.output, await readFile("public/long-way.mp4"), "video/mp4");
    await set("project", p.id, p);
    const { key } = await call(page.request, "grant", {
      kind: "gift",
      id: job.id,
      message: "For Jo",
      closing: "Always yours",
      pin: "4321",
      cover: p.draft.scenes[0].photo,
    });
    await recipient.addInitScript(() => {
      document.documentElement?.removeAttribute("data-permission");
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: async () => {
            document.documentElement.dataset.permission = "yes";
            const canvas = document.createElement("canvas");
            canvas.width = 320;
            canvas.height = 240;
            const ctx = canvas.getContext("2d")!;
            ctx.fillStyle = "#f8d092";
            ctx.fillRect(0, 0, 320, 240);
            const stream = canvas.captureStream(12);
            const audio = new AudioContext();
            await audio.resume();
            const source = audio.createOscillator(),
              mic = audio.createMediaStreamDestination();
            source.connect(mic);
            source.start();
            stream.addTrack(mic.stream.getAudioTracks()[0]);
            let i = 0;
            const timer = setInterval(() => {
              ctx.fillStyle = i++ % 4 ? "#f8d092" : "#d57439";
              ctx.fillRect(0, 0, 320, 240);
              if (!stream.active) {
                clearInterval(timer);
                source.stop();
                void audio.close();
              }
            }, 70);
            return stream;
          },
        },
      });
    });
    await recipient.goto("/gift#" + key);
    await recipient.getByLabel("Gift PIN").fill("1111");
    await recipient.getByRole("button", { name: "Unlock" }).click();
    await expect(recipient.getByText("Check your gift PIN.")).toBeVisible();
    await recipient.getByLabel("Gift PIN").fill("4321");
    await recipient.getByRole("button", { name: "Unlock" }).click();
    await expect(recipient.getByText("Open your film")).toBeVisible();
    await recipient
      .getByAltText("Gift cover")
      .evaluate((img) => (img as HTMLImageElement).decode());
    await recipient.screenshot({
      path: "docs/qa/reveal-en-375.png",
      fullPage: true,
    });
    await recipient.getByText("Open your film").click();
    await expect(recipient.getByText("Always yours")).toBeVisible();
    await expect(recipient.getByText("Download MP4")).toHaveCount(0);
    await recipient
      .locator("video")
      .first()
      .evaluate((v) => (v as HTMLVideoElement).play());
    await recipient.getByText(/I’m 18/).click();
    await recipient.getByText("Add a short video").click();
    expect(
      await recipient.locator("html").getAttribute("data-permission"),
    ).toBeNull();
    await recipient.getByText("Record video").click();
    await expect(recipient.getByText("Stop video")).toBeVisible();
    await recipient.waitForTimeout(1300);
    await recipient.getByText("Stop video").click();
    await expect(recipient.getByLabel("Review video")).toBeVisible();
    await expect(recipient.getByText("Retake video")).toBeVisible();
    await recipient.getByLabel("Your thank-you").fill("All my love.");
    await recipient.getByText(/Allow this reply/).click();
    await sizeCheck(recipient);
    await recipient.getByRole("button", { name: "Send thank-you" }).click();
    await expect(
      recipient
        .getByText("Delete my thank-you note")
        .or(recipient.locator(".alert")),
    ).toBeVisible({ timeout: 45000 });
    expect(await recipient.locator(".alert").allTextContents()).toEqual([]);
    await expect(recipient.getByText("Delete my thank-you note")).toBeVisible({
      timeout: 45000,
    });
    const state: Studio = await call(page.request, "state");
    const reply = state.queue[0];
    expect(reply.epilogue).toBe(true);
    expect(reply.clip).toBeTruthy();
    const path = "/api/media?gift=1&book=1&id=" + reply.clip;
    expect((await recipient.request.get(path)).status()).toBe(404);
    await call(page.request, "moderate", { choice: "bonus", id: reply.id });
    const updated = await call(recipient.request, "view", { scope: "gift" });
    expect(updated.book.pages.at(-1).note).toBe("All my love.");
    expect((await recipient.request.get(path)).status()).toBe(200);
    await recipient.getByText("Delete my thank-you note").click();
    await expect(
      recipient.getByRole("button", { name: "Send thank-you" }),
    ).toBeVisible();
    expect((await recipient.request.get(path)).status()).toBe(404);
    expect((await call(page.request, "state")).queue).toHaveLength(0);
    const body = {
      scope: "gift",
      rights: true,
      text: "A private reply.",
      submission: "repeat-test",
    };
    await call(recipient.request, "contribute", body);
    await call(recipient.request, "contribute", body);
    const queue = (await call(page.request, "state")).queue;
    expect(queue).toHaveLength(1);
    expect(
      (
        await post(page.request, "moderate", {
          choice: "bonus",
          id: queue[0].id,
        })
      ).status(),
    ).toBe(403);
    await call(page.request, "moderate", {
      choice: "discard",
      id: queue[0].id,
    });
    await call(page.request, "revoke", { kind: "gift" });
    expect(
      (await post(recipient.request, "view", { scope: "gift" })).status(),
    ).toBe(403);
  } finally {
    await recipient.close();
    await purge(initial.id);
  }
});

test("an old invitation tab cannot send a family message to a different project", async ({
  page,
  browser,
}) => {
  const second = await browser.newPage(),
    guest = await browser.newPage();
  const a = await start(page.request),
    b = await start(second.request);
  try {
    await stable(guest);
    const invite = async (request: APIRequestContext, title: string) =>
      call(request, "grant", { kind: "invite", message: title });
    const first = await invite(page.request, "Question A"),
      other = await invite(second.request, "Question B");
    await guest.goto("/contribute#" + first.key);
    await guest.getByText(/I’m 18/).click();
    await guest.getByLabel("Your memory").fill("This message belongs to A.");
    await call(guest.request, "open", { key: other.key });
    await guest.getByText("Send to organizer").click();
    await expect(
      guest.getByText("Open your private link again."),
    ).toBeVisible();
    expect((await call(second.request, "state")).queue).toHaveLength(0);
    expect((await call(page.request, "state")).queue).toHaveLength(0);
  } finally {
    await purge(a.id);
    await purge(b.id);
    await guest.close();
    await second.close();
  }
});
