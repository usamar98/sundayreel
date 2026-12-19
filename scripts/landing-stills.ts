// Rebuild only public example derivatives with node --import tsx scripts/landing-stills.ts.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { films, storyData } from "../lib/films";
async function makeStills() {
  const dir = "public/strip";
  await mkdir(dir, { recursive: true });
  const images: [string, string, number][] = films.map((f) => [
    f.slug,
    storyData(f, false).poster,
    480,
  ]);
  images.push(
    ["duffel", "/stills/duffel.webp", 850],
    ["meadow", "/stills/meadow.webp", 850],
  );
  for (const [id, src, width] of images) {
    const info = await sharp("public" + src)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(dir + "/" + id + ".webp");
    console.log(id, info.width, info.size);
  }
}
void makeStills();
