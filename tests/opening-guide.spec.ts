import { test, expect } from "@playwright/test";
import { films, storyData } from "../lib/films";

test("the moving gallery pauses, supports keys and plays only on request", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const media: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(".mp4")) media.push(r.url());
  });
  await page.goto("/");
  const card = page.locator(".arcScene").nth(6);
  const position = () => card.evaluate((el) => el.getBoundingClientRect().x);
  const x = await position();
  await expect.poll(position).toBeLessThan(x - 1);
  await page.locator(".pauseArc").click();
  await expect(page.locator(".pauseArc")).toHaveText("Resume motion");
  const stopped = await position();
  await page.waitForTimeout(350);
  expect(await position()).toBeCloseTo(stopped, 0);
  await card.press("ArrowRight");
  const next = page.locator(".arcScene").nth(7);
  await expect(next).toBeFocused();
  await expect(next).toBeInViewport();
  expect(media).toHaveLength(0);
  await next.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect
    .poll(() =>
      dialog.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(next).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".pauseArc")).toHaveCount(0);
});

for (const de of [false, true]) {
  test(
    (de ? "DE" : "EN") +
      " guided gift uses the chosen opening, recovers a private upload and plays a free preview",
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const path = de ? "/de" : "";
      const film = storyData(films[1], de);
      await page.setViewportSize({ width: de ? 320 : 390, height: 844 });
      await page.goto(path || "/");
      await page.locator("#first-action .btn").click();
      const name = page.locator(".recipientField input");
      await expect(name).toHaveValue("");
      await expect(page.locator(".guideNext")).toBeDisabled();
      await page.locator(".guideFor button").first().click();
      await page.locator(".recipientChoices button").first().click();
      await expect(name).toHaveValue(film.name);
      await page.locator(".guideNext").click();
      await page.locator(".guideOccasions button").nth(1).click();
      const first = page.locator(".guideStories article").first();
      await expect(first.locator("h3")).toHaveText(film.title);
      await first.locator("button").first().click();
      await expect(page.getByRole("dialog").locator("video")).toHaveAttribute(
        "src",
        film.video,
      );
      await page.getByRole("dialog").locator(".btn").click();
      const upload = page.locator(".picker input").first();
      await expect(upload).toBeDisabled();
      await page.locator(".guideNavigation .icon").click();
      await expect(page.locator(".plotActions .btn")).toContainText(film.title);
      await page.locator(".plotActions .btn").click();
      await page.locator(".sheet .check input").check();
      await upload.setInputFiles("public/stills/2.webp");
      await expect(page.locator(".guidePhoto")).toBeVisible();
      await page.locator(".guideNext").click();
      const line = page.locator(".openingGuide textarea");
      await expect(line).toHaveValue("");
      await expect(page.getByText(film.question)).toBeVisible();
      const text = de
        ? "Wir haben immer das blaue Geschirr genommen."
        : "We always brought the blue plate downstairs.";
      const saved = page.waitForResponse(
        (r) =>
          r.url().endsWith("/api/save") &&
          r.request().postData()?.includes(text) === true,
      );
      await line.fill(text);
      expect((await saved).ok()).toBeTruthy();
      await page.reload();
      await expect(line).toHaveValue(text);
      expect(page.url()).toMatch(/\/studio#guide-5$/);
      await page
        .locator(".languageSwitch select")
        .first()
        .selectOption(de ? "en-US" : "de-DE");
      await expect(line).toHaveValue(text);
      await expect(page.locator(".guideSummary strong")).toHaveText(film.name);
      await page
        .locator(".languageSwitch select")
        .first()
        .selectOption(de ? "de-DE" : "en-US");
      await page.locator(".guideSummary .plain").click();
      await expect(page.locator(".guidePhoto")).toBeVisible();
      await page.locator(".guideNext").click();
      await page.locator(".guidePage5 .sheet > button.btn").last().click();
      await expect(
        page.getByLabel(de ? "Erster Satz" : "Opening line"),
      ).toHaveValue(text);
      expect(page.url()).not.toContain("#guide");
      await expect(page.locator(".openingGuide")).toHaveCount(0);
      const play = page.getByRole("button", {
        name: de ? "Vorschau abspielen" : "Play preview",
        exact: true,
      });
      await play.click();
      await expect(play).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
}
test("a family can skip the template and use only a photo and voice note", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".homeMast .btn").click();
  await page.getByRole("button", { name: "For our family" }).click();
  await expect(page.locator(".recipientField input")).toHaveValue("Our family");
  await page.locator(".guideNext").click();
  await page.locator(".guideOccasions button").nth(4).click();
  await page.getByRole("button", { name: "Start without a template" }).click();
  await page.locator(".sheet .check input").check();
  await page
    .locator(".picker input")
    .first()
    .setInputFiles("public/stills/1.webp");
  await page.locator(".guideNext").click();
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/save") &&
      !!r.request().postDataJSON().draft.scenes[0]?.voice,
  );
  await page
    .locator("input[type=file][accept*=audio]")
    .first()
    .setInputFiles("worker/assets/the-long-way-home/0.wav");
  const { draft } = await (await saved).json();
  expect(draft.template).toBeUndefined();
  expect(draft.occasion).toBe("family");
  await page.reload();
  await expect(page.locator(".openingGuide audio")).toBeVisible();
  await expect(page.locator(".openingGuide textarea")).toHaveValue("");
  await page.locator(".guidePage5 .sheet > button.btn").click();
  await expect(page.getByLabel("Opening line")).toHaveValue("Our family");
});

test("an existing owner keeps the original story when using a new landing page link", async ({
  page,
}) => {
  await page.goto("/studio#guide");
  await page.locator(".recipientField input").fill("Aria");
  await page.locator(".guideNext").click();
  await page.locator(".guideOccasions button").nth(6).click();
  await page.locator(".plotActions button").first().click();
  await expect(page.locator(".guidePage4")).toBeVisible();
  await page.goto("/?story=first-pancake");
  await page.locator("#first-action a").click();
  await expect(page.locator(".openingGuide")).toHaveCount(0);
  await expect(page.getByLabel("Who is the film for?")).toHaveValue("Aria");
  await expect(page.getByLabel("Occasion")).toHaveValue("friendship");
  await expect(page.getByText(storyData(films[1], false).question)).toHaveCount(
    0,
  );
});
