import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs/promises";
const base = process.env.BASE || "http://127.0.0.1:3210";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  for (const width of [390, 1440]) {
    const ctx = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 960 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.stats = { lcp: 0, cls: 0, eventDuration: 0 };
      for (const type of ["largest-contentful-paint", "layout-shift", "event"])
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => {
            if (type === "largest-contentful-paint")
              window.stats.lcp = e.startTime;
            if (type === "layout-shift" && !e.hadRecentInput)
              window.stats.cls += e.value;
            if (type === "event" && e.interactionId)
              window.stats.eventDuration = Math.max(
                window.stats.eventDuration,
                e.duration,
              );
          }),
        ).observe({ type, buffered: true, durationThreshold: 16 });
    });
    for (const route of [
      "/",
      "/60th-birthday-video",
      "/tools/birthday-video-planner",
      "/pricing",
      "/studio",
      "/examples/the-long-way-home",
      "/examples",
      "/examples/memory-book",
      "/de",
      "/de/erinnerungsbuch",
      "/de/studio",
    ]) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      if (route.endsWith("/studio"))
        await page.locator("form, .sheet, .work label").first().waitFor();
      if (route.endsWith("buch") || route.endsWith("-book"))
        await page.locator(".rb-spread").waitFor();
      const first = await page.evaluate(() => ({
        ...window.stats,
        bytes: performance
          .getEntriesByType("resource")
          .reduce((a, r) => a + r.transferSize, 0),
        videoRequests: performance
          .getEntriesByType("resource")
          .filter((r) => r.name.endsWith(".mp4")).length,
      }));
      const scan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      if (route === "/")
        await page
          .getByText("Can I fix a name or a date before I pay?")
          .click();
      if (route.endsWith("buch") || route.endsWith("-book"))
        await page.locator(".rb-nav>button").last().click();
      if (route === "/60th-birthday-video")
        await page.locator("input[type=checkbox]").first().check();
      if (route.includes("planner"))
        await page.getByLabel("Opening seconds").fill("10");
      await page.waitForTimeout(300);
      const metrics = {
        width,
        route,
        ...first,
        eventDuration: await page.evaluate(() => window.stats.eventDuration),
        violations: scan.violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target.join(" ")),
        ]),
      };
      results.push(metrics);
      console.log(
        route,
        width,
        metrics.lcp,
        metrics.cls,
        JSON.stringify(metrics.violations).slice(0, 150),
      );
    }
    await ctx.close();
  }
  await fs.mkdir("docs/qa", { recursive: true });
  await fs.writeFile(
    "docs/qa/lab.json",
    JSON.stringify(
      { date: new Date(), browser: browser.version(), results },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
