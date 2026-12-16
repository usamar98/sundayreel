import { expect, test } from "@playwright/test";
import { brand, canonicalOrigin } from "../lib/brand";
import {
  alternates,
  englishPath,
  localizedPath,
  privatePaths,
} from "../lib/locales";
import sitemap from "../app/sitemap";

const legacy = /sunday(?:[\W_]|%20|&nbsp;|&#160;)*reels?/i;
test("all published routes, assets and alternate links identify the same bilingual site", async ({
  request,
  page,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locations.sort()).toEqual(
    sitemap()
      .map((x) => x.url)
      .sort(),
  );
  expect(new Set(locations).size).toBe(locations.length);
  expect(xml).not.toMatch(legacy);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: " + canonicalOrigin + "/sitemap.xml");
  expect(robots).not.toMatch(legacy);
  const titles = new Set<string>();
  const links = new Set<string>();
  for (const loc of locations) {
    const { origin, pathname } = new URL(loc);
    expect(origin).toBe(canonicalOrigin);
    const de = pathname === "/de" || pathname.startsWith("/de/");
    const r = await request.get(pathname, { maxRedirects: 0 });
    expect(r.status(), pathname).toBe(200);
    const html = await r.text();
    expect(legacy.test(html), pathname).toBe(false);
    // Read the initial document without executing app scripts or loading remote assets.
    const doc = await page.evaluate((input) => {
      const d = new DOMParser().parseFromString(input, "text/html");
      const meta = (k: string) =>
        d.head
          .querySelector('meta[name="' + k + '"],meta[property="' + k + '"]')
          ?.getAttribute("content");
      return {
        title: d.title,
        lang: d.documentElement.lang,
        canonical: d.head
          .querySelector('link[rel="canonical"]')
          ?.getAttribute("href"),
        desc: meta("description"),
        robots: meta("robots"),
        site: meta("og:site_name"),
        og: meta("og:url"),
        ogTitle: meta("og:title"),
        x: meta("twitter:title"),
        images: [meta("og:image"), meta("twitter:image")],
        alternates: Object.fromEntries(
          [...d.head.querySelectorAll("link[hreflang]")].map((a) => [
            a.getAttribute("hreflang"),
            a.getAttribute("href"),
          ]),
        ),
        links: [
          ...d.querySelectorAll("a[href],source[src],video[src],track[src]"),
        ]
          .map((a) => a.getAttribute("href") || a.getAttribute("src") || "")
          .filter((l) => l.startsWith("/")),
        schemas: [
          ...d.querySelectorAll('script[type="application/ld+json"]'),
        ].map((x) => JSON.parse(x.textContent || "{}")),
      };
    }, html);
    expect(doc.title, pathname).toContain(brand);
    expect(titles.has(doc.title), doc.title).toBe(false);
    titles.add(doc.title);
    expect(doc.lang).toBe(de ? "de-DE" : "en-US");
    expect(doc.desc?.length, pathname).toBeGreaterThan(25);
    expect(doc.robots || "").not.toContain("noindex");
    expect(new URL(doc.canonical!).href).toBe(loc);
    expect(new URL(doc.og!).href).toBe(loc);
    expect(doc.site).toBe(brand);
    expect(doc.ogTitle).toBe(doc.title);
    expect(doc.x).toBe(doc.title);
    for (const src of doc.images) {
      const image = new URL(src!);
      expect(image.origin).toBe(canonicalOrigin);
      links.add(image.pathname);
    }
    const expected = alternates(englishPath(pathname)).languages;
    expect(Object.keys(doc.alternates).sort()).toEqual(
      Object.keys(expected).sort(),
    );
    for (const [lang, url] of Object.entries(expected)) {
      expect(new URL(doc.alternates[lang]!).href, pathname + lang).toBe(url);
      expect(locations.includes(url)).toBe(true);
    }
    expect(doc.schemas.length, pathname).toBeGreaterThan(0);
    for (const s of doc.schemas) {
      expect(JSON.stringify(s)).not.toMatch(
        /127\.0\.0\.1|localhost|\.vercel\.app|\/api\/media/,
      );
      for (const v of s["@graph"] || [])
        if (v["@type"] === "VideoObject") {
          for (const url of [v.contentUrl, ...v.thumbnailUrl]) {
            expect(new URL(url).origin).toBe(canonicalOrigin);
            links.add(new URL(url).pathname);
          }
        }
    }
    for (const link of doc.links) {
      expect(link.startsWith("//")).toBe(false);
      links.add(new URL(link, loc).pathname);
    }
  }
  for (const path of privatePaths)
    for (const locale of ["en-US", "de-DE"] as const) {
      const res = await request.get(localizedPath(path, locale));
      expect(res.headers()["x-robots-tag"]).toContain("noindex");
      const body = await res.text();
      expect(legacy.test(body)).toBe(false);
      expect(body.split("</head>")[0]).not.toContain('rel="canonical"');
    }
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe(brand);
  for (const icon of manifest.icons) links.add(icon.src);
  for (const path of ["/icon.svg", "/apple-icon.png", ...links]) {
    if (locations.includes(canonicalOrigin + path)) continue;
    const head = await request.head(path, { maxRedirects: 0 });
    expect(head.status(), path).toBe(200);
  }
  console.log(
    titles.size,
    "unique titles,",
    links.size,
    "distinct internal destinations checked",
  );
  await page.goto("/tools/birthday-video-planner");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header .brand")).toBeVisible();
  await expect(page.locator("header nav")).toBeHidden();
});
test("mobile wordmark and menu preserve the selected language", async ({
  page,
}) => {
  for (const width of [320, 375, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const lang of ["en-US", "de-DE"] as const) {
      await page.goto(localizedPath("/", lang));
      const logo = page.locator("header .brand");
      await expect(logo).toHaveText(brand);
      const button = page.locator("header button[aria-expanded]");
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      const pricing = localizedPath("/pricing", lang);
      await page.locator('header nav a[href="' + pricing + '"]').click();
      await expect(page).toHaveURL(pricing);
      await page.locator("header .brand").click();
      await expect(page).toHaveURL(localizedPath("/", lang));
    }
  }
});
