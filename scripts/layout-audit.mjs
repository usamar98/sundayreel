import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const origin = "http://127.0.0.1:3210";
const browser = await chromium.launch({ channel: "chrome" });
const widths = [320, 375, 390, 430, 768, 1024, 1240, 1440, 1920];
const problems = [],
  pages = [];
const dePrivate = [
  "/de/studio",
  "/de/studio?sample=1",
  "/de/geschenk",
  "/de/mitmachen",
  "/de/fortsetzen",
];
try {
  const page = await browser.newPage({
    baseURL: origin,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const xml = await (await page.request.get("/sitemap.xml")).text();
  const routes = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  if (!routes.length) throw Error("Missing sitemap");
  let route = "";
  page.on("pageerror", (e) => problems.push({ route, error: e.name }));
  for (route of [
    ...routes,
    "/studio",
    "/studio?sample=1",
    "/gift",
    "/contribute",
    "/resume",
    ...dePrivate,
  ]) {
    const response = await page.goto(route, { waitUntil: "load" });
    if (response.status() !== 200)
      problems.push({ route, status: response.status() });
    if (route.includes("/studio"))
      await page.locator(".work label").first().waitFor();
    if (["/examples/memory-book", "/de/erinnerungsbuch"].includes(route))
      await page.locator(".rb-spread").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 736 ? 844 : 940 });
      const state = await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const logo = document.querySelector(".brand");
        const bounds = logo?.getBoundingClientRect();
        const overlap =
          bounds &&
          [...logo.parentElement.children].some((el) => {
            if (el === logo || el.tagName === "SCRIPT") return false;
            const rect = el.getBoundingClientRect();
            return (
              rect.width > 0 &&
              rect.left < bounds.right - 1 &&
              rect.right > bounds.left + 1 &&
              rect.top < bounds.bottom - 1 &&
              rect.bottom > bounds.top + 1
            );
          });
        const wordmark =
          !bounds ||
          bounds.left < 0 ||
          bounds.right > innerWidth + 1 ||
          logo.scrollWidth > logo.clientWidth + 1 ||
          !!overlap;
        return {
          wordmark,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          broken: [...document.images].filter(
            (i) => i.currentSrc && i.complete && !i.naturalWidth,
          ).length,
        };
      });
      if (state.overflow > 0 || state.broken || state.wordmark)
        problems.push({ route, width, ...state });
    }
    pages.push(route);
  }
  await mkdir("docs/qa", { recursive: true });
  await writeFile(
    "docs/qa/layout.json",
    JSON.stringify({ pages, widths, problems }, null, 2),
  );
  console.log(
    pages.length,
    "pages,",
    pages.length * widths.length,
    "layouts,",
    problems.length,
    "problems",
    problems.slice(0, 15),
  );
  if (problems.length) process.exitCode = 1;
} finally {
  await browser.close();
}
