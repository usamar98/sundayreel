// Compare the two QA capture sets at the original viewport dimensions.
// The output measures visual changes. Review the images for intentional copy or layout changes.
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
const rows = [];
for (const width of [390, 1440]) {
  const height = width === 390 ? 844 : 940;
  for (const page of ["home", "dad", "pricing", "help", "studio", "sample"]) {
    const key = page + "-" + width;
    const before = sharp("docs/qa/before/" + key + ".png");
    const after = sharp("docs/qa/after/" + key + ".png");
    const region = { top: 0, left: 0, width, height };
    const a = await before.metadata(),
      b = await after.metadata();
    if (a.width !== width || b.width !== width)
      throw Error(key + " horizontal overflow");
    const [left, right] = await Promise.all(
      [before, after].map((im) =>
        im.extract(region).removeAlpha().raw().toBuffer(),
      ),
    );
    let changed = 0;
    for (let i = 0; i < left.length; i += 3)
      if ([0, 1, 2].some((j) => Math.abs(left[i + j] - right[i + j]) > 12))
        changed++;
    const row = {
      page,
      width,
      height,
      oldHeight: a.height,
      newHeight: b.height,
      changedPercent: Number(((100 * changed) / (width * height)).toFixed(2)),
    };
    console.log(key, row.changedPercent);
    rows.push(row);
    if (page === "home")
      await sharp({
        create: {
          width: width * 2 + 8,
          height,
          channels: 3,
          background: "#b6a799",
        },
      })
        .composite(
          [left, right].map((input, i) => ({
            input,
            left: i * (width + 8),
            top: 0,
            raw: { width, height, channels: 3 },
          })),
        )
        .png()
        .toFile("docs/qa/home-comparison-" + width + ".png");
  }
}
await writeFile("docs/qa/comparison.json", JSON.stringify(rows, null, 2));
