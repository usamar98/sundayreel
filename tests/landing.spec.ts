import { expect, test } from "@playwright/test";
import { films, storyData } from "../lib/films";
import { price } from "../lib/pricing";
import { localizedPath } from "../lib/locales";

for (const de of [false, true]) {
  const locale = de ? "de-DE" : "en-US";
  const home = localizedPath("/", locale);
  test(
    locale + " homepage keeps the free opening and the selected story in reach",
    async ({ page }) => {
      const traffic: string[] = [],
        errors: string[] = [];
      page.on("request", (r) => {
        if (/\.mp4|\/api\/event/.test(r.url())) traffic.push(r.url());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(home);
      const start = page.locator("#first-action .btn");
      const player = page.locator("#film");
      await expect(start).toHaveAttribute(
        "href",
        localizedPath("/studio#guide", locale),
      );
      await expect(page.locator(".editionStart")).toHaveCount(3);
      for (const [width, height] of [
        [320, 640],
        [375, 667],
        [390, 844],
        [430, 932],
        [768, 1024],
        [1024, 768],
        [1240, 800],
        [1440, 900],
      ]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => document.fonts.ready);
        await expect(start).toBeInViewport({ ratio: 1 });
        const categories = page.locator(".shelfHead nav");
        await expect
          .poll(() =>
            categories.evaluate((el) => {
              const bounds = el.getBoundingClientRect();
              const first = el.querySelector("button")!.getBoundingClientRect();
              const active = el
                .querySelector('[aria-pressed="true"]')!
                .getBoundingClientRect();
              return (
                first.left >= bounds.left - 1 &&
                active.right <= bounds.right - 20
              );
            }),
          )
          .toBe(true);
        await expect(
          page
            .locator(".filmShelf a:visible")
            .filter({ hasText: de ? "Alle Filme" : "All films" }),
        ).toHaveCount(1);
        expect(
          await page.evaluate(() => document.body.scrollWidth),
        ).toBeLessThanOrEqual(width);
        expect(
          await page
            .locator(".mast")
            .evaluate(
              (el) =>
                el.querySelector("nav")!.getBoundingClientRect().right <=
                el.querySelector(".headActions")!.getBoundingClientRect().left,
            ),
        ).toBe(true);
      }
      expect(traffic).toEqual([]);
      await page.setViewportSize({ width: 390, height: 844 });
      const strip = page.locator(".reelTrack button");
      await expect(strip).toHaveCount(6);
      await page.locator(".moreStories").click();
      await expect(strip).toHaveCount(films.length);
      for (let i = 0; i < films.length; i++) {
        const stripButton = strip.nth(i);
        const title = await stripButton.locator("..").locator("h3").innerText();
        const fixture = films.find((f) => storyData(f, de).title === title)!;
        const data = storyData(fixture, de);
        await stripButton.click();
        const modal = page.getByRole("dialog");
        await expect(modal.locator("video")).toHaveAttribute("src", data.video);
        await expect(modal.locator("a.btn")).toHaveAttribute(
          "href",
          localizedPath(data.template + "#guide", locale),
        );
        await page.keyboard.press("Escape");
        await expect(modal).toHaveCount(0);
        await expect(player.locator("h2")).toHaveText(data.title);
        await expect(player.locator("video")).toHaveAttribute(
          "src",
          data.video,
        );
        await expect(start).toHaveAttribute(
          "href",
          localizedPath(data.template + "#guide", locale),
        );
        await expect(page.locator(".giftSample article .btn")).toHaveAttribute(
          "href",
          localizedPath(data.template + "#guide", locale),
        );
        await expect(page.locator(".mast .btn")).toHaveAttribute(
          "href",
          localizedPath(data.template + "#guide", locale),
        );
        await expect(page.locator(".shelfInfo .plain").last()).toHaveAttribute(
          "href",
          localizedPath(data.template + "#guide", locale),
        );
        const box = await player.locator("h2").boundingBox();
        const play = await player.locator(".coverPlay span").boundingBox();
        expect(box!.y + 1, data.title).toBeGreaterThan(play!.y + play!.height);
      }
      expect(traffic.filter((url) => url.includes("/api/event"))).toEqual([]);
      await strip.last().press("ArrowRight");
      await expect(strip.first()).toBeFocused();
      await page.locator(".shelfHead nav button").nth(1).click();
      const mom = storyData(films[1], de);
      await expect(player.locator("h2")).toHaveText(mom.title);
      await page.locator(".railArrows .plain").click();
      const video = player.locator("video");
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeGreaterThan(0.05);
      await player.locator(".transport button").first().click();
      await expect
        .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
        .toBe(true);
      await player.locator(".transport button").nth(1).click();
      expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
      await video.evaluate((v: HTMLVideoElement) => {
        v.currentTime = 14.7;
        return v.play();
      });
      await expect(player.locator(".screenEnd a")).toHaveAttribute(
        "href",
        localizedPath(mom.template + "#guide", locale),
      );
      await player.locator(".screenEnd button").click();
      await expect(player.locator(".screenEnd")).toHaveCount(0);
      await page.locator(".railArrows button").nth(1).click();
      const dance = storyData(films[2], de);
      await expect(start).toHaveAttribute(
        "href",
        localizedPath(dance.template + "#guide", locale),
      );
      await expect(
        page
          .locator(".mast nav a")
          .filter({ hasText: de ? "Preise" : "Pricing" }),
      ).toHaveAttribute(
        "href",
        localizedPath("/pricing?story=kitchen-dance", locale),
      );
      await page.locator("#prices select").selectOption("CA");
      const tier = page.locator(".editionStart").last();
      await expect(tier).toHaveAttribute(
        "href",
        /market=CA&edition=extended&occasion=anniversary&template=kitchen-dance/,
      );
      await tier.click();
      await expect(page.locator(".selectedEdition")).toContainText(
        price("extended", "CA", locale),
      );
      await expect(page.locator(".selectedEdition")).toContainText("03:00");
      await expect(page.locator(".guidePage1")).toBeVisible();
      await page.locator(".guideNavigation button").last().click();
      await expect(
        page
          .locator("select")
          .filter({ has: page.locator('option[value="anniversary"]') })
          .first(),
      ).toHaveValue("anniversary");
      await expect(page.locator("textarea").first()).toHaveValue("");
      await expect(page.getByText(dance.question)).toBeVisible();
      expect(errors).toEqual([]);
    },
  );

  test(
    locale + " memory, book, QR print and local gift reply demos",
    async ({ page }) => {
      const traffic: string[] = [],
        errors: string[] = [];
      page.on("request", (r) => {
        if (r.method() === "POST") traffic.push(new URL(r.url()).pathname);
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(home);
      await page.locator("#how .steps button").nth(1).click();
      await expect(page.locator("#scene figcaption")).toContainText(
        de ? "Pfannkuchen" : "pancake",
      );
      await page.locator("#how button.inlineLink").click();
      const scene = page.locator("#scene video");
      await expect
        .poll(() => scene.evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeGreaterThan(0.05);
      await page.locator("#how .steps button").first().click();
      await expect(scene).toBeHidden();
      expect(await scene.evaluate((v: HTMLVideoElement) => v.paused)).toBe(
        true,
      );
      // Stay in the three-step explanation, away from the persistent primary actions.
      await page
        .locator("#how")
        .evaluate((el) =>
          window.scrollTo(0, el.getBoundingClientRect().top + scrollY + 40),
        );
      await expect(page.locator(".mobilePreview")).toBeVisible();
      await page.locator("#album").scrollIntoViewIfNeeded();
      await expect(page.locator(".mobilePreview")).toHaveCount(0);
      const rb = page.locator(".rb-reader");
      for (const i of [0, 1]) {
        await page.locator(".albumChoice button").nth(i).click();
        await rb.locator(".rb-flip").click();
        await expect(rb.locator(".rb-back")).toContainText(
          i ? "June" : "Ellie",
        );
        await rb.locator(".rb-nav>button").last().click();
        await rb
          .getByText(de ? "Damals und heute" : "Then & now", { exact: true })
          .click();
        await rb.getByRole("slider").press("ArrowRight");
        await expect(rb.getByRole("slider")).toHaveValue("51");
      }
      const gift = page.locator("#gift");
      await gift.scrollIntoViewIfNeeded();
      await expect(gift.locator(".sampleCard img")).toHaveAttribute(
        "src",
        /^data:image\/svg\+xml;base64,/,
      );
      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => {
        window.print = () => {
          document.body.dataset.printed = String(
            document.body.classList.contains("printDemo"),
          );
        };
      });
      await gift
        .locator(".sampleCard button")
        .evaluate((b: HTMLButtonElement) => b.click());
      await expect(page.locator("body")).toHaveAttribute(
        "data-printed",
        "true",
      );
      await expect(page.locator(".opening")).toBeHidden();
      await expect(page.locator(".sampleCard")).toBeVisible();
      await page.evaluate(() => dispatchEvent(new Event("afterprint")));
      await page.emulateMedia({ media: "screen" });
      await gift.locator(".giftPhone .btn").click();
      await gift.locator("video").evaluate((v: HTMLVideoElement) => v.play());
      await expect
        .poll(() =>
          gift
            .locator("video")
            .evaluate((v: HTMLVideoElement) => v.currentTime),
        )
        .toBeGreaterThan(0.05);
      await gift.locator("textarea").fill("This stays on this screen.");
      await gift.locator(".row button").first().click();
      await expect(gift.locator("blockquote")).toHaveText(
        "This stays on this screen.",
      );
      await gift.locator(".row button").last().click();
      await expect(gift.locator("video")).toHaveCount(0);
      await gift.locator(".giftPhone button.btn").click();
      await expect(gift.locator("textarea")).toHaveValue("");
      expect(traffic).toEqual([]);
      expect(errors).toEqual([]);
    },
  );
}
