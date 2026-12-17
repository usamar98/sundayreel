import { localizedPath, type Locale } from "./locales";
import deMessages from "./de.json";
const dict: Record<string, string> = deMessages;
const formats: [RegExp, string][] = [
  [
    /^Choose (\d+)–(\d+) distinct photos \((\d+) selected\)\.$/,
    "Wähle $1–$2 verschiedene Fotos ($3 ausgewählt).",
  ],
  [
    /^Use up to (\d+) voice notes\.$/,
    "Verwende höchstens $1 Sprachnachrichten.",
  ],
  [
    /^Adjust the pace to (\d+(?:–\d+)?) seconds\.$/,
    "Passe die Dauer auf $1 Sekunden an.",
  ],
  [/^Uploading (\d+) of (\d+)$/, "Hochladen $1 von $2"],
  [/^Reading scene (\d+) of (\d+)$/, "KI-Stimme für Szene $1 von $2"],
];
const austrian: Record<string, string> = {
  Retirement: "Pension",
  "60th birthday party checklist": "Checkliste für die Feier zum 60er",
  "Which recipe did everyone ask for?":
    "Nach welchem Rezept haben alle gefragt?",
};
// A saved plan is a legacy summary, separate from the customer's story.
export function planLabel(value: string, locale: Locale) {
  const match =
    /^(\d+) (?:photos|Fotos) · (\d+) (?:voice notes|Sprachnachrichten) · (\d+:\d\d) (?:planned|geplant)$/.exec(
      value,
    );
  if (!match) return value;
  const [, photos, voices, time] = match;
  return locale.startsWith("de")
    ? `${photos} Fotos · ${voices} Sprachnachrichten · ${time} geplant`
    : `${photos} photos · ${voices} voice notes · ${time} planned`;
}
// Translate interface keys only. Never pass customer-entered lines or recordings to this function.
export function translator(locale: Locale) {
  const de = locale.startsWith("de");
  function t(en: string, german?: string) {
    if (!de) return en;
    if (german !== undefined) return german;
    const key = en.trim();
    if (locale === "de-AT" && Object.hasOwn(austrian, key))
      return en.replace(key, () => austrian[key]);
    if (Object.hasOwn(dict, key)) return en.replace(key, () => dict[key]);
    for (const [pattern, format] of formats)
      if (pattern.test(key)) return key.replace(pattern, format);
    return en;
  }
  return { locale, de, t, href: (path: string) => localizedPath(path, locale) };
}
