// Build the static icon set and social artwork from the same mark, type
// and authorized photograph as the homepage. No remote fonts or network calls.
import { chromium } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { Sun } from "../app/ui";
import { brandConfig } from "../lib/brand";

async function generate() {
  await mkdir("public/brand", { recursive: true });
  const sun = renderToStaticMarkup(createElement(Sun));
  const logo = (size: number, radius: number) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" color="#fff8ea"><title>${brandConfig.name}</title><rect width="512" height="512" rx="${radius}" fill="#bd4c21"/>${sun.replace("<svg ", `<svg width="${size}" height="${size * 0.76}" x="${(512 - size) / 2}" y="${(512 - size * 0.76) / 2}" `)}</svg>`;
  await writeFile("app/icon.svg", logo(382, 134) + "\n");
  for (const [filename, size, radius, scale] of [
    ["app/apple-icon.png", 180, 0, 365],
    ["public/brand/icon-192.png", 192, 100, 382],
    ["public" + brandConfig.logo, 512, 100, 382],
    ["public/brand/maskable-512.png", 512, 0, 328],
  ] as const)
    await sharp(Buffer.from(logo(scale, radius)))
      .resize(size)
      .png()
      .toFile(filename);
  const photo = await readFile("public/stills/share.jpg", "base64");
  const font = await readFile(
    "node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-normal.woff2",
    "base64",
  );
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      offline: true,
    });
    await page.setContent(`<!doctype html><style>
      @font-face{font-family:Newsreader;font-weight:200 800;src:url(data:font/woff2;base64,${font})}
      body{margin:0;background:#fbf8f0}
      img{width:1200px;height:477px;display:block;object-fit:cover;object-position:center top}
      header{display:flex;height:153px;align-items:center;gap:18px;justify-content:center;font:560 72px/1 Newsreader;letter-spacing:-3.6px;color:#24231d}
      span{margin-top:16px}
      svg{color:#c45126;width:94px}
    </style><img src="data:image/jpeg;base64,${photo}" alt=""><header>${sun}<span>${brandConfig.name}</span></header>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "public" + brandConfig.social,
      type: "jpeg",
      quality: 92,
    });
  } finally {
    await browser.close();
  }
}
void generate();
