import { origin } from "./catalog";
import { newGermanPaths } from "./new-routes";

export const locales = ["en-US", "en-CA", "de-DE", "de-AT"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (value: unknown): value is Locale =>
  locales.includes(value as Locale);
export const germanPaths: Record<string, string> = {
  "/": "/de",
  "/pricing": "/de/preise",
  "/help": "/de/hilfe",
  "/privacy": "/de/datenschutz",
  "/60th-birthday-video": "/de/video-zum-60-geburtstag",
  "/birthday-video-maker": "/de/geburtstagsvideo-erstellen",
  "/examples/the-long-way-home": "/de/beispiele/der-lange-heimweg",
  "/tools/birthday-video-planner": "/de/geburtstagsvideo-planer",
  "/guides/what-to-say-in-a-birthday-video": "/de/ratgeber/geburtstagsgruesse",
  "/studio": "/de/studio",
  "/contribute": "/de/mitmachen",
  "/resume": "/de/fortsetzen",
  "/gift": "/de/geschenk",
  "/examples": "/de/beispiele",
  "/examples/memory-book": "/de/erinnerungsbuch",
  ...newGermanPaths,
};
const reverse = new Map(
  Object.entries(germanPaths).map(([en, de]) => [de, en]),
);
export function englishPath(path: string) {
  return reverse.get(path) ?? path;
}
export function localizedPath(path: string, locale: Locale) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const initial = path.split(/[?#]/)[0],
    suffix = path.slice(initial.length),
    canonical = englishPath(initial);
  return (
    (locale.startsWith("de")
      ? (germanPaths[canonical] ?? canonical)
      : canonical) + suffix
  );
}
export const privatePaths = ["/studio", "/gift", "/contribute", "/resume"];
export function localeFor(
  path: string,
  preference?: string | null,
  browser?: string | null,
): Locale {
  const de = path === "/de" || path.startsWith("/de/");
  const wanted = preference?.startsWith(de ? "de" : "en")
    ? preference
    : browser?.split(",")[0].split(";")[0];
  if (de) return wanted?.toLowerCase() === "de-at" ? "de-AT" : "de-DE";
  return wanted?.toLowerCase() === "en-ca" ? "en-CA" : "en-US";
}
export function alternates(path: string, locale: Locale = "en-US") {
  const languages = Object.fromEntries(
    locales.map((l) => [l, origin + localizedPath(path, l)]),
  );
  languages.en = languages["en-US"];
  languages.de = languages["de-DE"];
  languages["x-default"] = languages["en-US"];
  return { canonical: origin + localizedPath(path, locale), languages };
}
export const uiLanguage = () =>
  typeof document === "undefined"
    ? "en-US"
    : localeFor(location.pathname, document.documentElement.lang);
