import type { MetadataRoute } from "next";
import { routes, indexing } from "@/lib/search";
import { origin, samplePath } from "@/lib/catalog";
import { films, storyData } from "@/lib/films";
import { guides } from "@/lib/guides";
import { watchFilm } from "@/lib/public-films";
import { alternates } from "@/lib/locales";
import { newPublicPaths } from "@/lib/new-routes";

// Next's metadata serializer inserts video text into XML without escaping.
const xmlText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function visibleImages(path: string, poster?: string) {
  if (path === "/" || path === "/60th-birthday-video")
    return ["/stills/cover-1536.webp", "/stills/duffel.webp", "/stills/8.webp"];
  if (path === "/birthday-video-maker")
    return ["/stills/1.webp", "/stills/6.webp"];
  if (path === "/examples") return films.map((f) => storyData(f, false).poster);
  if (path === "/examples/memory-book") return ["/films/first-pancake-1.webp"];
  const guide = guides[path.slice(1)];
  if (guide) return [storyData(films[guide.film], false).poster];
  if (path === samplePath && poster) return [poster, "/stills/duffel.webp"];
  return poster ? [poster] : [];
}

export default function sitemap(): MetadataRoute.Sitemap {
  if (!indexing) return [];
  const paths = new Set([...Object.keys(routes), ...newPublicPaths]);
  return Array.from(paths).flatMap((path) => {
    const { languages } = alternates(path);
    return (["en", "de"] as const).map(
      (lang): MetadataRoute.Sitemap[number] => {
        const watch = watchFilm(path, lang === "de");
        const images = visibleImages(path, watch?.data.poster);
        // No lastmod unless the page has a reliable editorial revision date.
        return {
          url: languages[lang],
          alternates: { languages },
          images: images.map((src) => origin + src),
          videos: watch
            ? [
                {
                  title: xmlText(watch.data.title),
                  description: xmlText(watch.data.description),
                  thumbnail_loc: origin + watch.data.poster,
                  content_loc: origin + watch.data.video,
                  duration: watch.seconds,
                  publication_date: watch.uploaded,
                  requires_subscription: "no",
                },
              ]
            : undefined,
        };
      },
    );
  });
}
