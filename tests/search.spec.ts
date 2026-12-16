import sitemapEntries from "../app/sitemap";
import { test, expect } from "@playwright/test";
import { routes } from "../lib/search";
import {
  price,
  origin,
  enabled,
  offers,
  samplePath,
  sampleLines,
} from "../lib/catalog";
test("crawler sees canonical content, JSON-LD, paths and downloadable assets", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text(),
    robots = await (await request.get("/robots.txt")).text();
  const titles = new Set(),
    links = new Set<string>();
  for (const path of Object.keys(routes)) {
    const r = await request.get(path + "?utm_content=party&tracking=secret", {
      maxRedirects: 0,
    });
    expect(r.status(), path).toBe(200);
    const html = await r.text(),
      head = html.split("</head>")[0];
    const title = /<title>([^<]*)<\/title>/.exec(head)?.[1];
    expect(title).toBeTruthy();
    expect(titles.has(title)).toBe(false);
    titles.add(title);
    expect(new URL(head.match(/rel="canonical" href="([^"]+)"/)![1]).href).toBe(
      origin + path,
    );
    expect(head).not.toContain("noindex");
    expect(head).not.toContain("utm_content");
    expect(sitemap).toContain("<loc>" + origin + path + "</loc>");
    const json = html.match(
      /<script type="application\/ld\+json">(.*?)<\/script>/,
    )?.[1];
    expect(JSON.parse(json!)["@graph"].length).toBeGreaterThan(0);
    const raw = html.replace(/<script[\s\S]*?<\/script>/g, "");
    expect(raw).toContain("<h1");
    expect(raw).toContain('href="/studio');
    expect(raw).not.toMatch(
      /sk_test_|sk_live_|\.private\/|\/api\/media|example\.test|whsec_/,
    );
    if (
      [
        "/",
        "/60th-birthday-video",
        "/pricing",
        "/birthday-video-maker",
      ].includes(path)
    )
      expect(raw).toContain(price());
    if (path === "/pricing")
      for (const [key, o] of Object.entries(offers))
        expect(raw.includes("$" + o.dollars)).toBe(
          enabled.some((k) => k === key),
        );
    if (path === samplePath) {
      expect(raw).toContain("<video");
      expect(raw).toContain("<track");
      expect(json).toContain("PT15S");
      expect(raw).toContain(sampleLines[2]);
    }
    if (path === "/help")
      expect(raw).toContain(
        "Opening the private streaming link requires internet access.",
      );
    for (const m of raw.matchAll(/<a[^>]+href="(\/[^"]*)"/g))
      links.add(m[1].split(/[?#]/)[0]);
  }
  for (const path of Object.keys(routes))
    expect(links.has(path), path).toBe(true);
  for (const path of links)
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(
      200,
    );
  expect(sitemap.match(/<loc>/g)?.length).toBe(sitemapEntries().length);
  expect(sitemapEntries().length).toBeGreaterThanOrEqual(Object.keys(routes).length*2);
  expect(sitemap).not.toMatch(/\/studio|\/gift|\/api\/|\/resume|\/contribute/);
  expect(robots).toContain("OAI-SearchBot");
  expect(robots).toContain("GPTBot");
  for (const path of ["/studio", "/resume", "/gift", "/contribute"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["referrer-policy"]).toBe("no-referrer");
  }
  expect((await request.get("/unknown-film")).status()).toBe(404);
  for (const file of [
    "/stills/cover-1536.webp",
    "/long-way.vtt",
    "/long-way.mp4",
  ])
    expect((await (await request.get(file)).body()).length).toBeGreaterThan(
      100,
    );
});
test("sample, deep links, guide, planner and occasion persist", async ({
  page,
}) => {
  await page.goto(samplePath);
  await page.getByRole("button", { name: "Play The Long Way Home" }).click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((el) => (el as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0.1);
  await page.getByText("00:09").click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((el) => (el as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThanOrEqual(9);
  await page.goto("/guides/what-to-say-in-a-birthday-video");
  await page.locator("textarea").fill("You put the kettle on.");
  await expect(page.getByText(/kettle on.*Happy birthday/)).toBeVisible();
  await page.goto("/tools/birthday-video-planner");
  await page.getByLabel("Seconds per message").fill("18");
  await expect(page.getByText("02:00")).toBeVisible();
  await page.getByText("Use this plan").click();
  await expect(page.getByText(/Your plan.*02:00/)).toBeVisible();
});
for (const width of [320, 390, 768, 1440]) {
  test("layout " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...Object.keys(routes), "/studio"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      if (path === "/studio")
        await expect(page.getByLabel("Occasion")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.body.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
    }
  });
}
