import { attachVoiceFixture } from "./voice-browser";
import { brand, bookName, filmName } from "../lib/brand";
import { main, price } from "../lib/catalog";
import QRCode from "qrcode";
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { test, expect, type Page } from "@playwright/test";
import { lines } from "./fixture";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";
const fixtureDir = process.env.REEL_DATA || "test-results/buyer";
async function capture(page: Page, name: string) {
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth <= innerWidth))
    .toBe(true);
  await page.screenshot({
    path:
      (process.env.TEST_FAL_VOICE === "1" ? fixtureDir + "/" : "docs/qa/") +
      name +
      ".jpg",
    fullPage: true,
    quality: 87,
    mask: [page.locator(".giftCard img,input[readonly]")],
  });
}
test("personal preview, review, checkout, watch and delete", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(380000);
  const speech =
    process.env.TEST_FAL_VOICE === "1"
      ? await attachVoiceFixture(page, baseURL!)
      : undefined;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", async (res) => {
    if (res.status() >= 400 && res.url().includes("/api/"))
      console.log(
        res.status(),
        res.url().split("/api/")[1].split("?")[0],
        (await res.text().catch(() => "")).slice(0, 100),
      );
  });
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(Error("No microphone")) },
    });
  });
  await page.goto("/60th-birthday-video");
  await page
    .getByRole("link", { name: "Preview my film free" })
    .first()
    .click();
  await expect(page.getByLabel("Occasion")).toHaveValue("sixty");
  await capture(page, "studio");
  await page.getByLabel("Who is the film for?").fill("Dad");
  await page.getByText("I’m 18", { exact: false }).click();
  await btn("Record").click();
  await expect(page.getByText(/Microphone unavailable/)).toBeVisible();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/0.webp");
  await expect(page.getByAltText("Your opening")).toBeVisible();
  const memory = "We kept an orange ticket in the glovebox " + Date.now() + ".";
  await page.locator("textarea").first().fill(memory);
  if (speech) {
    await expect(page.getByLabel("AI narrator")).toHaveValue("female");
    await page.getByLabel("AI narrator").selectOption("male");
    expect(speech.length).toBe(0);
  }
  await btn(
    speech ? "Preview free with AI voice" : "Preview my film free",
  ).click();
  await expect(page.getByLabel("Opening line")).toHaveValue(memory);
  if (speech) {
    const audio = page.locator("audio[controls]").first();
    const played = page.waitForResponse("**/api/played", { timeout: 15000 });
    await audio.evaluate((a) => (a as HTMLAudioElement).play());
    expect((await played).status()).toBe(200);
    await expect(btn("Keep this opening")).toBeEnabled();
    await audio.evaluate((a) => (a as HTMLAudioElement).pause());
  }
  await page.getByText("Crop & color").click();
  await expect(page.getByLabel("Zoom")).toBeEnabled();
  await page.getByLabel("Zoom").press("ArrowRight");
  await expect(page.getByLabel("Zoom")).toHaveValue("1.05");
  await page
    .getByLabel("Opening line")
    .fill("The old wagon was our Saturday bus.");
  await expect(page.getByText("Saved privately")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Opening line")).toHaveValue(
    "The old wagon was our Saturday bus.",
  );
  await expect(page.getByLabel("Zoom")).toHaveValue("1.05");
  if (speech) {
    await expect(page.getByLabel("AI narrator")).toHaveValue("male");
    expect(speech.length).toBe(1);
  }
  await btn(speech ? "Preview with AI voice" : "Render these changes").click();
  await expect(page.locator("video")).toBeVisible({ timeout: 30000 });
  await page.locator("video").evaluate((v) => (v as HTMLVideoElement).play());
  await expect(btn("Keep this opening")).toBeEnabled();
  await capture(page, "opening");
  await btn("Keep this opening").click();
  await expect(
    page.getByText("Your storyboard", { exact: false }).first(),
  ).toBeVisible();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles(
      lines.slice(1).map((_, i) => "public/stills/" + (i + 1) + ".webp"),
    );
  await expect(page.locator(".thumb")).toHaveCount(8, { timeout: 50000 });
  const coach = page.getByText("Guide me through my memories");
  await coach.click();
  await page.getByLabel("Interview tone").selectOption("Nostalgic");
  await page.getByLabel("Photo for this answer").selectOption({ index: 1 });
  const answer = "On Sundays Dad always said “you pick the road.”";
  await page
    .getByLabel("What happened immediately after this photograph?")
    .fill(answer);
  await btn("Use this answer").click();
  await expect(page.locator(".thumb")).toHaveCount(8);
  await expect(page.getByText("Saved privately")).toBeVisible();
  await page.locator(".thumb").nth(1).click();
  await expect(page.getByLabel("Scene words")).toHaveValue(answer);
  await btn("Undo answer").click();
  await expect(page.getByLabel("Scene words")).toHaveValue("");
  await coach.click();
  await page.getByText("Timing, date & comparison").click();
  await page.getByLabel("Year or approximate date").fill("Around 1996");
  await page.getByLabel("Milestone title").fill("Driving lesson");
  await page.getByLabel("Location", { exact: true }).fill("Portland");
  await expect(page.locator(".thumb").nth(1)).toContainText("Driving lesson");
  await page.getByRole("button", { name: /Fit unlocked scenes to/ }).click();
  await page.locator(".thumb").first().click();
  await expect(btn("Approve scene")).toBeEnabled();
  await btn("Approve scene").click();
  for (let i = 1; i < 8; i++) {
    await page.getByLabel("Scene words").fill(lines[i]);
    await btn("Approve scene").click();
  }
  await capture(page, "storyboard");
  const book = page.locator(".bookEdit");
  await book.locator("summary").first().click();
  await expect(book.locator(".rb-reader .rb-spread")).toBeVisible();
  await book.getByText(/Around 1996.*Driving lesson/).click();
  await expect(book.locator(".rb-kicker")).toContainText("Portland");
  await book.locator(".rb-nav>button").first().click();
  await book.locator("details summary").first().click();
  await book
    .getByLabel("Personal note")
    .first()
    .fill("One ticket for the two of us. <script>neverRun()</script>");
  await book.getByLabel("Handwritten caption").first().fill("That Saturday");
  await book.getByText("Approve memory book").click();
  await expect(page.getByText("Saved privately")).toBeVisible();
  await expect(book.getByText("Book approved")).toBeVisible();
  await book.locator("summary").first().click();
  await btn(
    speech ? "Preview film with AI voice" : "Watch full storyboard",
  ).click();
  await page
    .getByLabel("Recovery email")
    .fill("test-" + Date.now() + "@example.test");
  await btn("Send verification link").click();
  await page.getByText("Open simulated email link").click();
  await btn("Confirm email and open film").click();
  await expect(page.getByText(/Recovery confirmed/)).toBeVisible();
  await expect(page.locator("video")).toBeVisible({ timeout: 50000 });
  await page.locator("video").evaluate((v) => (v as HTMLVideoElement).play());
  await page.getByText(/I’ve reviewed every line/).click();
  await capture(page, "review");
  if (speech) {
    // Two opening texts, then only the seven unrecorded lines in the full cut.
    expect(speech.length).toBe(9);
    expect(
      speech.every(
        (c) => c.language_code === "en" && c.voice === speech[0].voice,
      ),
    ).toBe(true);
  }
  await btn("Checkout · " + price()).click();
  await btn("Pay " + price() + " in test mode").click();
  const download = page.getByRole("link", { name: "Download MP4" });
  await expect(download).toBeVisible({ timeout: 100000 });
  const savedFilm = page.waitForEvent("download");
  await download.click();
  const mp4 = await savedFilm;
  expect(mp4.suggestedFilename()).toBe(filmName);
  expect(await mp4.failure()).toBeNull();
  await mp4.saveAs(path.resolve(fixtureDir, "fixture.mp4"));
  if (speech) expect(speech.length).toBe(9);
  await page
    .getByText(
      main.offline
        ? /Allow film and offline book downloads/
        : /Allow film download\./,
    )
    .click();
  await btn("Create private gift link").click();
  await expect(page.locator(".giftCard img")).toBeVisible();
  await capture(page, "delivery");
  const link = await page
    .getByLabel("Private link", { exact: true })
    .inputValue();
  expect(new URL(link).origin).toBe(new URL(page.url()).origin);
  expect(new URL(link).pathname).toBe("/gift");
  await expect(page.locator(".giftCard")).toContainText(brand);
  const qr = await page.locator(".giftCard img").getAttribute("src");
  // Chrome and Node use different PNG compressors. Compare the printed
  // pattern, keeping grant URLs and image bytes out of assertion output.
  const pixels = Buffer.from(qr!.split(",")[1], "base64");
  const reference = await QRCode.toBuffer(link, { width: 360, margin: 3 });
  const mono = (b: Buffer) => sharp(b).greyscale().raw().toBuffer();
  expect((await mono(pixels)).equals(await mono(reference))).toBe(true);
  if (process.env.QA_DECODE_QR === "1") {
    const decoded = execFileSync(
      "python",
      [
        "-c",
        "import cv2,numpy,sys; im=cv2.imdecode(numpy.frombuffer(sys.stdin.buffer.read(),dtype=numpy.uint8),0); sys.stdout.write(cv2.QRCodeDetector().detectAndDecode(im)[0])",
      ],
      { input: pixels, encoding: "utf8", windowsHide: true },
    );
    expect(decoded === link).toBe(true);
  }
  const email = page.locator('a[href^="mailto:?subject="]').last();
  expect(
    new URL((await email.getAttribute("href"))!).searchParams.get("subject"),
  ).toContain(brand);
  const receiver = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await receiver.goto(link);
  await btnFor(receiver, "Open your film").click();
  await receiver
    .locator("video")
    .evaluate((v) => (v as HTMLVideoElement).play());
  await expect(receiver.getByText(/Record a private thank-you/)).toBeVisible();
  await expect(receiver.getByText(price())).toHaveCount(0);
  await capture(receiver, "gift");
  await btnFor(receiver, "Read your memory book").click();
  await expect(receiver.locator(".rb-copy")).toContainText(
    "One ticket for the two of us.",
  );
  if (main.offline) {
    const exportWait = receiver.waitForEvent("download", { timeout: 60000 });
    await btnFor(receiver, "Download offline book").click();
    const file = path.resolve(fixtureDir, "fixture-book.html");
    const exported = await exportWait;
    expect(exported.suggestedFilename()).toBe(bookName);
    await exported.saveAs(file);
    const html = await readFile(file, "utf8");
    expect(html.includes("/api/media")).toBe(false);
    expect(html.includes(link)).toBe(false);
    expect(html.includes("<script>neverRun()")).toBe(false);
    const offline = await browser.newPage();
    await offline.context().setOffline(true);
    await offline.goto(pathToFileURL(file).href);
    await expect(offline).toHaveTitle(brand + " | Family Memory Book");
    await expect(offline.locator("footer")).toHaveText(brand);
    await expect(offline.locator(".rb-copy")).toContainText("One ticket");
    await offline.getByText("View cover").click();
    await expect(offline.locator(".rb-cover h2")).toContainText("Dad");
    await expect
      .poll(() =>
        offline
          .locator(".rb-cover img")
          .evaluate((el: HTMLImageElement) => el.naturalWidth),
      )
      .toBeGreaterThan(0);
    await offline.getByText("Open the book →").click();
    await offline.getByText(/Play film/).click();
    await expect
      .poll(() =>
        offline
          .locator("video")
          .evaluate((v: HTMLVideoElement) => v.currentTime),
      )
      .toBeGreaterThan(0.1);
    await offline.keyboard.press("ArrowRight");
    await expect(offline.locator(".rb-folio").first()).toHaveText("3");
    await offline.close();
  } else {
    await expect(btnFor(receiver, "Download offline book")).toHaveCount(0);
  }
  await btnFor(receiver, "Close memory book").click();
  const note = Buffer.alloc(48044);
  note.write("RIFF");
  note.writeUInt32LE(48036, 4);
  note.write("WAVEfmt ", 8);
  note.writeUInt32LE(16, 16);
  note.writeUInt16LE(1, 20);
  note.writeUInt16LE(1, 22);
  note.writeUInt32LE(24000, 24);
  note.writeUInt32LE(48000, 28);
  note.writeUInt16LE(2, 32);
  note.writeUInt16LE(16, 34);
  note.write("data", 36);
  note.writeUInt32LE(48000, 40);
  await receiver.getByText(/I’m 18/).click();
  await receiver
    .locator("input[type=file][accept*=audio]")
    .setInputFiles({ name: "thanks.wav", mimeType: "audio/wav", buffer: note });
  await btnFor(receiver, "Send thank-you").click();
  await btnFor(receiver, "Delete my thank-you note").click();
  await expect(btnFor(receiver, "Send thank-you")).toBeVisible();
  await receiver.close();
  await btn("Revoke gift link").click();
  await btn("Delete project").click();
  await btn("Permanently delete film & links").click();
  await expect(page.getByLabel("Occasion")).toBeVisible();
  expect(errors).toEqual([]);
});
function btnFor(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
test("downloaded fixture plays offline", async ({ page, context }) => {
  const file = path.resolve(fixtureDir, "fixture.mp4");
  expect((await readFile(file)).length).toBeGreaterThan(10000);
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await page.locator("video").evaluate(async (el) => {
    const v = el as HTMLVideoElement;
    v.muted = true;
    v.currentTime = 47;
    await v.play();
  });
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((v) => (v as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(47.2);
});
