import { brand, origin, samplePath } from "./catalog";
import { films, storyData } from "./films";
import { localizedPath, type Locale } from "./locales";

export const documentaryPath = "/examples/the-saturday-bus";

// Only curated watch pages belong here. Never construct asset paths from a query,
// a customer project or a signed media link.
export function watchFilm(path: string, de: boolean) {
  const full = path === documentaryPath;
  const film = films.find((f) => path === "/examples/" + f.slug);
  if (!film && !full) return;
  const story = storyData(film ?? films[0], de);
  const base = "/films/the-saturday-bus." + story.lang;
  const data = full
    ? {
        ...story,
        slug: "the-saturday-bus",
        title: de ? "Der Samstagsbus" : "The Saturday Bus",
        description: de
          ? "Eine Tochter erinnert sich an die Samstage mit Papa. Vom ersten Fahrrad bis zum letzten Tanz auf der Geburtstagsfeier."
          : "A daughter remembers Saturdays with Dad, from learning to ride a bike to the last dance at the birthday party.",
        label: de
          ? "Familienfilm in drei Kapiteln"
          : "Family film in three chapters",
        video: base + ".mp4",
        poster: "/stills/6.webp",
        posterAlt: de
          ? "Zwei Kinder sitzen im offenen Kofferraum eines Kombis am See"
          : "Two children sitting together in the open back of a station wagon by a lake",
        captions: base + ".vtt",
        path,
        template: "/studio?occasion=birthday",
      }
    : story;
  const chapters = full
    ? [
        { start: 0, end: 15, name: de ? "Der Kombi" : "The station wagon" },
        {
          start: 15,
          end: 78,
          name: de ? "Was ich von dir gelernt habe" : "What you taught me",
        },
        { start: 78, end: 92, name: de ? "Die Zeit mit dir" : "Time with you" },
      ]
    : [];
  return {
    data,
    film,
    full,
    chapters,
    seconds: full ? 92 : 15,
    // First successful public deployments, independent of subsequent page edits.
    uploaded:
      path === samplePath && !de
        ? "2026-12-16T19:44:40Z"
        : "2026-12-17T14:23:12Z",
  };
}

export function videoObject(
  watch: NonNullable<ReturnType<typeof watchFilm>>,
  locale: Locale,
  transcript: string,
) {
  const { data, uploaded, full, chapters } = watch;
  const url = origin + localizedPath(data.path, locale);
  return {
    "@type": "VideoObject",
    "@id": url + "#video",
    mainEntityOfPage: { "@id": url + "#page" },
    publisher: {
      "@type": "Organization",
      "@id": origin + "/#organization",
      name: brand,
    },
    name: data.title,
    description: data.description,
    thumbnailUrl: [origin + data.poster],
    uploadDate: uploaded,
    contentUrl: origin + data.video,
    duration: full ? "PT1M32S" : "PT15S",
    isAccessibleForFree: true,
    inLanguage: data.lang,
    transcript,
    ...(full && {
      hasPart: chapters.map(({ start, end, name }) => ({
        "@type": "Clip",
        name,
        startOffset: start,
        endOffset: end,
        url: url + "?t=" + start,
      })),
    }),
  };
}
