import { test, expect, type Page } from "@playwright/test";
import { lines } from "./fixture";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";
async function capture(page: Page, name: string) {
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth <= innerWidth))
    .toBe(true);
  await page.screenshot({
    path: "docs/qa/" + name + ".jpg",
    fullPage: true,
    quality: 87,
    mask: [page.locator(".giftCard img,input[readonly]")],
  });
}
test("personal preview, review, checkout, watch and delete", async ({
  page,
  browser,
}) => {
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
  await page.locator("textarea").first().fill(lines[0]);
  await btn("Preview my film free").click();
  await expect(page.getByLabel("Opening line")).toBeVisible();
  await page
    .getByLabel("Opening line")
    .fill("The old wagon was our Saturday bus.");
  await expect(page.getByText("Saved privately")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Opening line")).toHaveValue(
    "The old wagon was our Saturday bus.",
  );
  await btn("Render these changes").click();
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
  await expect(btn("Approve scene")).toBeEnabled();
  await btn("Approve scene").click();
  for (let i = 1; i < 8; i++) {
    await page.getByLabel("Scene words").fill(lines[i]);
    await btn("Approve scene").click();
  }
  await capture(page, "storyboard");
  await btn("Watch full storyboard").click();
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
  await btn("Checkout · $69").click();
  await btn("Pay $69 in test mode").click();
  const download = page.getByRole("link", { name: "Download MP4" });
  await expect(download).toBeVisible({ timeout: 100000 });
  await btn("Create private gift link").click();
  await expect(page.locator(".giftCard img")).toBeVisible();
  await capture(page, "delivery");
  const link = await page
    .getByLabel("Private link", { exact: true })
    .inputValue();
  const receiver = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await receiver.goto(link);
  await btnFor(receiver, "Open your film").click();
  await receiver
    .locator("video")
    .evaluate((v) => (v as HTMLVideoElement).play());
  await expect(receiver.getByText(/Record a private thank-you/)).toBeVisible();
  await expect(receiver.getByText("$69")).toHaveCount(0);
  await capture(receiver, "gift");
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
    .locator("input[type=file]")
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
  const file = path.resolve(".private/fixture.mp4");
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
