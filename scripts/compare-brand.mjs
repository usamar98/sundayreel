// Local-only review gallery. Read matched screenshots without serving them.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
const folder = "docs/qa/rebrand/";
const results = [];
const views = {
  home: "Home",
  de: "Home in German",
  book: "German memory book",
  studio: "Film studio",
  examples: "Example gallery",
  pricing: "Pricing",
};
for (const width of [1440, 768, 390, 320]) {
  for (const [id, name] of Object.entries(views)) {
    const file = `${id}-${width}.png`;
    const [before, after] = await Promise.all(
      ["before", "after"].map(async (dir) =>
        sharp(await readFile(folder + dir + "/" + file))
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true }),
      ),
    );
    const { height } = before.info;
    if (
      [before, after].some(
        (x) =>
          x.info.width !== width ||
          x.info.height !== height ||
          x.info.channels !== 3,
      )
    )
      throw Error(file);
    let diff = 0,
      below = 0;
    const header = id === "book" ? 140 : 100;
    for (let i = 0; i < before.data.length; i += 3) {
      if (
        [0, 1, 2].some(
          (c) => Math.abs(before.data[i + c] - after.data[i + c]) > 12,
        )
      ) {
        diff++;
        if (i >= width * 3 * header) below++;
      }
    }
    results.push({
      name,
      width,
      height,
      file,
      header,
      changed: diff,
      below,
      percent: +((100 * diff) / width / height).toFixed(3),
    });
  }
}
const title = "Scenes of Us · Design review";
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{max-width:1440px;margin:3vw auto;padding:2vw;background:#fbf8f0;color:#24231d;font:16px/1.5 system-ui}a{color:#a43d20}h1,h2{font:normal 2.5rem/1.05 Georgia,serif;letter-spacing:-.04em}h2{font-size:1.7rem;margin:2.5em 0 .2em}nav{display:flex;gap:1.5rem}section{display:grid;grid-template-columns:1fr 1fr;gap:2vw}img{width:100%;height:auto;border:1px solid #dfd9cc;display:block;margin-top:.5rem}figure{margin:0;max-width:100%}small{color:#635f55}p{margin:.5em 0 1em}figcaption{font-weight:600}</style>
<main><h1>${title}</h1><p>Compare six screens at four widths. Select any capture to see it at full resolution.</p>
<nav>${[1440, 768, 390, 320].map((w) => `<a href="#home-${w}.png">${w}px</a>`).join("")}</nav>
${results
  .map(
    (r) => `<h2 id="${r.file}">${r.name} · ${r.width} × ${r.height}</h2>
<p><small>${r.percent}% of pixels changed. ${r.below} changed below the top ${r.header}px.</small></p>
<section>${["Before", "After"].map((label) => `<figure><figcaption>${label}</figcaption><a href="${label.toLowerCase()}/${r.file}"><img width="${r.width}" height="${r.height}" loading="lazy" alt="${r.name} ${label} at ${r.width}px" src="${label.toLowerCase()}/${r.file}"></a></figure>`).join("")}</section>`,
  )
  .join("")}
</main></html>`;
await writeFile(folder + "index.html", html);
await writeFile(folder + "comparison.json", JSON.stringify(results, null, 2));
console.log(
  results.length,
  "matched pairs. Maximum change",
  Math.max(...results.map((r) => r.percent)) + "%",
  "Differences outside headers",
  results.filter((r) => r.below > 0),
);
