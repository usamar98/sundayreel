import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
});
try {
  await fs.mkdir("docs/qa", { recursive: true });
  for (const width of [1440, 390, 320, 768]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 400 ? 844 : 960 },
      deviceScaleFactor: 1,
    });
    page.on("pageerror", (e) => console.log(e.message.slice(0, 220)));
    const res = await page.goto(process.env.BASE || "http://127.0.0.1:3210/", {
      waitUntil: "networkidle",
      timeout: 65000,
    });
    console.log(
      width,
      res.status(),
      await page.title(),
      await page.evaluate(() => document.body.scrollWidth),
    );
    await page.screenshot({
      path: "docs/qa/home-" + width + ".jpg",
      quality: 88,
    });
    if (width === 390 || width === 1440) {
      await page.goto(
        (process.env.BASE || "http://127.0.0.1:3210") + "/60th-birthday-video",
        { waitUntil: "networkidle" },
      );
      await page.screenshot({
        path: "docs/qa/birthday-" + width + ".jpg",
        quality: 88,
      });
      await page.goto(
        (process.env.BASE || "http://127.0.0.1:3210") +
          "/tools/birthday-video-planner",
        { waitUntil: "networkidle" },
      );
      await page.screenshot({
        path: "docs/qa/planner-" + width + ".jpg",
        quality: 88,
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
