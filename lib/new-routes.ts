import { films } from "./films";
export const subjects: Record<string, string> = {
  "birthday-video-for-mom": "geburtstagsvideo-fuer-mama",
  "birthday-video-for-dad": "geburtstagsvideo-fuer-papa",
  "grandparents-anniversary-video": "goldene-hochzeit-video",
  "family-documentary-maker": "familienfilm-erstellen",
  "digital-memory-book": "digitales-erinnerungsbuch",
  "interactive-photo-book": "interaktives-fotobuch",
  "video-memory-book": "fotobuch-mit-videos",
  "wedding-anniversary-video": "hochzeitstag",
  "retirement-video-maker": "abschiedsvideo",
  "memorial-video-maker": "erinnerungsvideo",
  "family-timeline-maker": "familienchronik",
  "photo-restoration": "foto-restaurieren",
};
export const newGermanPaths: Record<string, string> = {
  "/examples": "/de/beispiele",
  "/examples/memory-book": "/de/erinnerungsbuch",
  "/examples/the-saturday-bus": "/de/beispiele/der-samstagsbus",
  ...Object.fromEntries(
    films
      .slice(1)
      .map((f) => ["/examples/" + f.slug, "/de/beispiele/" + f.german]),
  ),
  ...Object.fromEntries(
    Object.entries(subjects).map(([k, v]) => ["/" + k, "/de/" + v]),
  ),
};
export const newPublicPaths = Object.keys(newGermanPaths);
