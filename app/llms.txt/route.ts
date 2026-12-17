import { brand, origin } from "@/lib/catalog";
import { indexing, pageInfo } from "@/lib/search";
import { guides } from "@/lib/guides";
import { localizedPath, type Locale } from "@/lib/locales";
import { documentaryPath } from "@/lib/public-films";

// Optional plain-text reading list. Only public resources go here.
export const dynamic = "force-static";
export function GET() {
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Robots-Tag": "noindex",
  };
  if (!indexing) return new Response(null, { status: 404, headers });
  function resources(locale: Locale) {
    const de = locale === "de-DE";
    const link = (path: string, title: string) =>
      "- [" + title + "](" + origin + localizedPath(path, locale) + ")";
    const item = (path: string) => link(path, pageInfo(path, locale).label);
    return [
      de ? "## Deutsch" : "## English",
      "",
      item("/"),
      item("/help"),
      item("/pricing"),
      item("/privacy"),
      item("/birthday-video-maker"),
      item("/60th-birthday-video"),
      item("/tools/birthday-video-planner"),
      item("/guides/what-to-say-in-a-birthday-video"),
      link(
        "/examples",
        de
          ? "Filmbeispiele mit Transkripten"
          : "Film examples with transcripts",
      ),
      link(
        documentaryPath,
        de
          ? "Der Samstagsbus · ganzer Film"
          : "The Saturday Bus · complete film",
      ),
      link(
        "/examples/memory-book",
        de
          ? "Interaktives Erinnerungsbuch ansehen"
          : "Explore an interactive memory book",
      ),
      ...Object.entries(guides).map(([slug, guide]) =>
        link("/" + slug, guide.title[de ? 1 : 0]),
      ),
    ];
  }
  return new Response(
    [
      "# " + brand,
      "",
      "> Scenes of Us turns family photographs, memories and optional voice notes into private films. The first 15 seconds are free to preview. Public examples feature fictional families.",
      "",
      ...resources("en-US"),
      "",
      ...resources("de-DE"),
      "",
    ].join("\n"),
    { headers },
  );
}
