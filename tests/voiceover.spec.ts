import { test, expect } from "@playwright/test";
import { attachVoiceFixture } from "./voice-browser";
import { stockVoice } from "../lib/fal";

test.skip(
  process.env.TEST_FAL_VOICE !== "1",
  "Run with the local voice test fixture and a dedicated worker.",
);
test("German voice selection, opting out, original audio priority and layout", async ({
  page,
  baseURL,
}) => {
  const calls = await attachVoiceFixture(page, baseURL!);
  const folder = process.env.REEL_DATA;
  await page.goto("/de/studio");
  await page.getByLabel("Für wen ist der Film?").fill("Mama");
  await page.getByText(/Ich bin mindestens 18/).click();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/1.webp");
  await expect(page.getByAltText("Dein Filmanfang")).toBeVisible();
  await page
    .locator("textarea")
    .first()
    .fill("Sonntags gab es den ersten Pfannkuchen immer für mich.");
  const voice = page.getByRole("combobox", { name: "KI-Stimme", exact: true });
  await expect(voice).toHaveValue("female");
  await expect(page.getByLabel("Filmsprache")).toHaveValue("de");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: folder + "/narrator-de-" + width + ".png",
        fullPage: true,
      });
  }
  await voice.selectOption("off");
  await expect(page.locator(".voiceNotice")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Kostenlos ausprobieren", exact: true })
    .click();
  await expect(page.getByLabel("Erster Satz")).toBeVisible();
  expect(calls.length).toBe(0);
  await page.getByRole("button", { name: "Foto oder Namen ändern" }).click();
  await voice.selectOption("male");
  await page
    .locator("input[type=file][accept*=audio]")
    .first()
    .setInputFiles("worker/assets/the-long-way-home/0.wav");
  await expect(page.locator("audio")).toBeVisible();
  await page
    .getByRole("button", { name: "Kostenlos ausprobieren", exact: true })
    .click();
  await expect(page.getByLabel("Erster Satz")).toBeVisible();
  expect(calls.length).toBe(0);
  await page.getByRole("button", { name: "Foto oder Namen ändern" }).click();
  await page.getByRole("button", { name: "Aufnahme entfernen" }).click();
  await page.getByRole("button", { name: "Kostenlose KI-Vorschau" }).click();
  await expect(page.getByLabel("Erster Satz")).toBeVisible();
  await expect(page.locator("audio[controls]")).toBeVisible();
  expect(calls).toMatchObject([
    { voice: stockVoice("de", "male"), language_code: "de" },
  ]);
  await voice.selectOption("female");
  await page.getByRole("button", { name: "Vorschau mit KI-Stimme" }).click();
  await expect(page.locator("audio[controls]")).toBeVisible();
  expect(calls[1]).toMatchObject({
    voice: stockVoice("de", "female"),
    language_code: "de",
  });
  await page.getByRole("button", { name: "Neu beginnen", exact: true }).click();
  await page
    .getByRole("button", { name: "Film und Links endgültig löschen" })
    .click();
  await expect(page.getByLabel("Für wen ist der Film?")).toHaveValue("");
});
test("capture the pricing cards on mobile and desktop", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 940 });
    await page.goto("/pricing");
    const prices = page.locator("#prices");
    await prices.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    await prices
      .locator("img")
      .evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
      );
    await prices.screenshot({
      path: process.env.REEL_DATA + "/pricing-" + width + ".png",
    });
  }
});
