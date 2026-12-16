import { test, expect } from "@playwright/test";
import { localNarrator } from "../lib/narrator";

test("an organizer can narrate an opening offline, preview it and remove the take", async ({
  page,
  baseURL,
}) => {
  test.skip(
    !localNarrator || new URL(baseURL!).hostname !== "127.0.0.1",
    "Requires a local narrator installation",
  );
  await page.goto("/studio?sample=1");
  await page.getByText(/I’m 18/).click();
  await page.getByRole("button", { name: "Try with sample photos" }).click();
  await expect(page.getByAltText("Your opening")).toBeVisible();
  await page
    .locator("textarea")
    .first()
    .fill("Dad always took the long way home after practice.");
  await page.getByRole("button", { name: "Preview my film free" }).click();
  const narrate = page.getByRole("button", {
    name: "Add AI narration on this computer",
  });
  await narrate.click();
  const audio = page.getByLabel("AI narration", { exact: true });
  await expect(audio).toBeVisible({ timeout: 50000 });
  await expect
    .poll(() => audio.evaluate((el) => (el as HTMLAudioElement).duration))
    .toBeGreaterThan(2);
  const video = page.locator("video");
  await expect(video).toBeVisible({ timeout: 35000 });
  await video.evaluate((v) => (v as HTMLVideoElement).play());
  await expect(
    page.getByRole("button", { name: "Keep this opening" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Remove narration" }).click();
  await expect(audio).toHaveCount(0);
  await expect(narrate).toBeEnabled();
  await page.getByRole("button", { name: "Start over" }).click();
  await page
    .getByRole("button", { name: "Permanently delete film & links" })
    .click();
  await expect(page.getByLabel("Occasion")).toBeVisible();
});
