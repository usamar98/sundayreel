import { test, expect } from "@playwright/test";
import { films, storyData } from "../lib/films";
import { newPublicPaths } from "../lib/new-routes";
import { localizedPath } from "../lib/locales";
test("two complete albums in both languages, player teardown, keyboard, swipe and drag", async ({
  browser,
}) => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1240, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 920 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    for (const de of [false, true]) {
      await p.goto(de ? "/de/erinnerungsbuch" : "/examples/memory-book");
      const screen = async (kind: string) => {
        await p.evaluate(() => document.fonts.ready);
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        if (kind === "first" || width === 390 || width === 1440)
          await p.screenshot({
            path:
              "docs/qa/book/" +
              (de ? "de-" : "en-") +
              width +
              "-" +
              kind +
              ".png",
            fullPage: true,
          });
      };
      const rb = p.locator(".rb-reader");
      await expect(rb.locator(".rb-title")).toContainText(
        de ? "Pfannkuchen" : "pancake",
      );
      const layout = await rb
        .locator(".rb-spread")
        .evaluate((n) => getComputedStyle(n).display);
      expect(layout).toBe(width >= 736 ? "grid" : "block");
      await screen("first");
      if (![390, 1440].includes(width)) continue;
      for (const dance of [false, true]) {
        if (dance) await p.locator(".albumTabs button").last().click();
        const story = dance ? "dance" : "pancake";
        await expect(rb.locator(".rb-folio").last()).toHaveText("2");
        await expect(rb.locator("video")).toHaveCount(0);
        await rb.getByText(de ? /Film abspielen/ : /Play film/).click();
        const video = rb.locator("video");
        await expect(video).toHaveAttribute(
          "src",
          storyData(films[dance ? 2 : 1], de).video,
        );
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
          .toBeGreaterThan(0.05);
        await video.evaluate((v: HTMLVideoElement) => {
          v.pause();
          v.currentTime = 7.2;
        });
        await expect
          .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
          .toBeGreaterThanOrEqual(2);
        await screen(story + "-play");
        const old = await video.elementHandle();
        await p.keyboard.press("ArrowRight");
        await expect(rb.locator(".rb-flip")).toBeVisible();
        expect(
          await old!.evaluate(
            (v) => (v as HTMLVideoElement).paused && !v.hasAttribute("src"),
          ),
        ).toBe(true);
        await rb.locator(".rb-flip").click();
        await expect(rb.locator(".rb-back")).toContainText(
          dance ? "June" : "Ellie",
        );
        await screen(story + "-back");
        await rb.locator(".rb-flip").click();
        await rb.locator(".rb-nav>button").last().click();
        await expect(rb.locator(".rb-folio").last()).toHaveText("6");
        await rb
          .getByText(de ? "Damals und heute" : "Then & now", { exact: true })
          .click();
        const slider = rb.getByRole("slider");
        await slider.focus();
        await slider.press("ArrowRight");
        await expect(slider).toHaveValue("51");
        const box = (await slider.boundingBox())!;
        await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await p.mouse.down();
        await p.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, {
          steps: 8,
        });
        await p.mouse.up();
        expect(Number(await slider.inputValue())).toBeGreaterThan(60);
        await screen(story + "-pair");
        await rb.getByText(de ? "Damals" : "Then", { exact: true }).tap();
        await expect(slider).toHaveValue("100");
        await rb.locator(".rb-nav>button").last().click();
        await rb.locator(".rb-left").evaluate((n) => {
          for (const [type, x] of [
            ["touchstart", 260],
            ["touchend", 20],
          ] as const) {
            const touch = new Touch({
              identifier: 1,
              target: n,
              clientX: x,
              clientY: 150,
            });
            n.dispatchEvent(
              new TouchEvent(type, {
                bubbles: true,
                touches: [touch],
                changedTouches: [touch],
              }),
            );
          }
        });
        await expect(rb.locator(".rb-flip")).toBeVisible();
      }
      if (!de) {
        await p.locator(".albumLanguage select").selectOption("de");
        await expect(rb.locator(".rb-flip")).toHaveText("Foto umdrehen");
      }
    }
    expect(errors).toEqual([]);
    await p.close();
  }
});
test("all localized gallery, editorial pages and ready videos", async ({
  request,
  page,
}) => {
  test.setTimeout(300000);
  for (const locale of ["en-US", "de-DE"] as const) {
    const de = locale === "de-DE";
    for (const path of newPublicPaths) {
      const href = localizedPath(path, locale);
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      const html = await response.text();
      expect(html, href).toContain('lang="' + locale + '"');
      expect(html, href).toContain('rel="canonical"');
      expect(html, href).toContain("BreadcrumbList");
    }
    for (const f of films) {
      const s = storyData(f, de);
      await page.goto(localizedPath(s.path, locale));
      const v = page.locator("video").first();
      await expect(v).toHaveAttribute("src", s.video);
      await expect(v.locator("track")).toHaveAttribute("src", s.captions);
      await v.evaluate(async (el: HTMLVideoElement) => {
        el.muted = true;
        await el.play();
        el.currentTime = 13;
      });
      await expect
        .poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime))
        .toBeGreaterThan(13.1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
    }
  }
});
test("example chooser, history, story-only template, and isolated example copies", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Choose an example").selectOption("first-pancake");
  await expect(page.locator("#film h2")).toHaveText("The First Pancake");
  await page.goBack();
  await expect(page.locator("#film h2")).toHaveText("The Long Way Home");
  for (const f of films.slice(1, 3)) {
    await page.goto("/examples/" + f.slug);
    await page.getByText("Create something similar").click();
    await expect(page.getByLabel("Occasion")).toHaveValue(f.occasion);
    await expect(page.getByLabel("Who is the film for?")).toHaveValue("");
    await expect(page.locator("textarea").first()).toHaveValue("");
    await expect(page.getByText(f.question[0])).toBeVisible();
    await page.goto("/examples/" + f.slug);
    await page.getByText("Try editing a copy").click();
    await expect(page.getByLabel("Who is the film for?")).toHaveValue(
      f.recipient[0],
    );
    await expect(page.locator("textarea").first()).toHaveValue(
      f.captions[0].join(" ").replaceAll("\n", " "),
    );
  }
});
