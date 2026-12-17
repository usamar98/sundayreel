import { expect, test } from "@playwright/test";
import { localizedPath } from "../lib/locales";
import { documentaryPath } from "../lib/public-films";
import { origin } from "../lib/catalog";

test("the combined Google sitemap is valid XML and lists only public media", async ({
  page,
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("xml");
  const parsed = await page.evaluate(
    (xml) => {
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      const ns = "http://www.google.com/schemas/sitemap-video/1.1";
      const videos = Array.from(doc.getElementsByTagNameNS(ns, "video"));
      const images = Array.from(
        doc.getElementsByTagNameNS(
          "http://www.google.com/schemas/sitemap-image/1.1",
          "loc",
        ),
      );
      return {
        error: doc.querySelector("parsererror")?.textContent,
        images: images.map((n) => n.textContent),
        films: videos.map((v) =>
          Object.fromEntries(
            Array.from(v.children).map((child) => [
              child.localName,
              child.textContent,
            ]),
          ),
        ),
      };
    },
    await sitemap.text(),
  );
  expect(parsed.error).toBeFalsy();
  expect(parsed.films).toHaveLength(28);
  expect(parsed.images.length).toBeGreaterThan(50);
  for (const f of parsed.films) {
    expect(f.content_loc).toMatch(
      /^https:\/\/www\.scenesofus\.com\/(films\/[a-z-]+\.(en|de)|long-way)\.mp4$/,
    );
    expect(f.thumbnail_loc).toContain(origin + "/");
    expect(Number(f.duration)).toBeGreaterThan(0);
    expect(f.title && f.description && f.publication_date).toBeTruthy();
  }
  for (const url of new Set(parsed.images)) {
    expect(url).toMatch(
      /^https:\/\/www\.scenesofus\.com\/(stills|films)\/.+\.webp$/,
    );
    expect(
      (
        await request.head(new URL(url!).pathname, { maxRedirects: 0 })
      ).status(),
    ).toBe(200);
  }
});

for (const locale of ["en-US", "de-DE"] as const) {
  const link = (path: string) => localizedPath(path, locale);
  test(
    locale + " book, guides and twenty answers are readable without JavaScript",
    async ({ browser }) => {
      const p = await browser.newPage({
        javaScriptEnabled: false,
        viewport: { width: 320, height: 820 },
      });
      try {
        await p.goto(link("/examples/memory-book"));
        await expect(p.locator(".rb-copy")).toContainText(
          locale === "de-DE" ? "Du hast" : "You always",
        );
        await expect(p.locator(".rb-frame img")).toHaveAttribute(
          "src",
          "/films/first-pancake-1.webp",
        );
        await p.locator(".rb-nav a").last().click();
        await expect(p.locator(".rb-folio").last()).toHaveText("4");
        await p.goto(link("/birthday-video-for-mom"));
        await expect(p.locator(".storySteps li")).toHaveCount(3);
        await expect(p.locator("article a.btn").first()).toHaveAttribute(
          "href",
          link("/studio?occasion=birthday"),
        );
        await p.goto(link("/help"));
        await expect(p.locator("details")).toHaveCount(20);
        const json = JSON.parse(
          (await p
            .locator('script[type="application/ld+json"]')
            .first()
            .textContent()) || "{}",
        );
        const faq = json["@graph"].find(
          (o: { "@type": string }) => o["@type"] === "FAQPage",
        );
        expect(faq.mainEntity).toHaveLength(20);
        for (const [index, q] of faq.mainEntity.entries()) {
          const detail = p.locator("details").nth(index);
          await expect(detail.locator("summary")).toHaveText(q.name);
          await expect(detail.locator("p")).toContainText(
            q.acceptedAnswer.text,
          );
        }
      } finally {
        await p.close();
      }
    },
  );
  test(
    locale +
      " documentary supports direct chapter URLs, chapter playback and transcript seeking",
    async ({ page }) => {
      await page.goto(link(documentaryPath) + "?t=78");
      const video = page.locator("video");
      const time = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
      await expect.poll(time).toBeCloseTo(78, 0);
      expect(await video.evaluate((v) => (v as HTMLVideoElement).paused)).toBe(
        true,
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        origin + link(documentaryPath),
      );
      await page.locator(".chapterLinks a").nth(1).click();
      await expect(page).toHaveURL(/\?t=15$/);
      await expect.poll(time).toBeGreaterThan(15);
      expect(await time()).toBeLessThan(30);
      await page.locator(".listRow a").nth(2).click();
      await expect.poll(time).toBeGreaterThanOrEqual(40);
      expect(await time()).toBeLessThan(52);
    },
  );
}
