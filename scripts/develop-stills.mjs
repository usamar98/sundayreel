// Extract the panels from a generated contact print and encode the selected shots for the renderer.
// node scripts/develop-stills.mjs original.png first-pancake 528,1007 [second-slug] [split-x]
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const [, , file, slug, points, other, split] = process.argv;
const { width, height } = await sharp(file).metadata();
const rows = [0, ...points.split(",").map(Number), height],
  columns = other
    ? [0, Number(split) || Math.floor(width / 2), width]
    : [0, width];
await mkdir("public/films", { recursive: true });
for (const [j, key] of [slug, other].entries())
  if (key)
    for (let i = 0; i < 3; i++) {
      const name = "public/films/" + key + "-" + (i + 1) + ".webp";
      const im = await sharp(file)
        .extract({
          top: rows[i] + 4,
          left: columns[j] + 4,
          width: columns[j + 1] - columns[j] - 8,
          height: rows[i + 1] - rows[i] - 8,
        })
        .webp({ quality: 94 })
        .toFile(name);
      console.log(name, im.width, im.height);
    }
