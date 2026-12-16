import { answers } from "./answers";
import { brandConfig } from "./brand";
import { planName, enabled, offers, proposedPricing, quote } from "./pricing";
import {
  localizedPath,
  alternates,
  privatePaths,
  type Locale,
} from "./locales";
import type { Metadata } from "next";
import { brand, origin, sampleTitle, samplePath, main, price } from "./catalog";
type PageInfo = {
  title: string;
  description: string;
  label: string;
  modified: string;
};
const entry = (
  title: string,
  description: string,
  label: string,
): PageInfo => ({ title, description, label, modified: "2026-12-17" });
export const routes: Record<string, PageInfo> = {
  "/": entry(
    "Personalized Family Documentary Films",
    "Turn family photos, memories and voice messages into a personalized documentary film. Create a meaningful gift for birthdays, anniversaries and the people you love.",
    "Home",
  ),
  "/60th-birthday-video": entry(
    "60th Birthday Video for Mom or Dad",
    "Turn family photos and voice notes into a private 60th birthday film. Watch a sample and preview your first 15 seconds free.",
    "60th birthday video",
  ),
  "/birthday-video-maker": entry(
    "Birthday Video Maker for Photos and Voice Notes",
    "Make a solo birthday film or collect family messages. Start with one photograph and decide who to invite after you watch the opening.",
    "Birthday video maker",
  ),
  [samplePath]: entry(
    sampleTitle + " | A 15-Second Birthday Film",
    "Watch a fictional daughter’s birthday gift for Dad. See the original memory, a timed transcript and how the last line makes the scene.",
    "The Long Way Home",
  ),
  "/pricing": entry(
    "Birthday Film Pricing and Revisions",
    "Preview your opening for free. The " +
      price() +
      " family documentary includes " +
      main.min +
      "–" +
      main.max +
      " photos, a private reveal and a downloadable film. No subscription.",
    "Pricing",
  ),
  "/tools/birthday-video-planner": entry(
    "Free Birthday Video Planner and Runtime Calculator",
    "Estimate a film’s length from photos, narration and separate voice messages. Print your plan or take it to the editor without signing up.",
    "Birthday video planner",
  ),
  "/guides/what-to-say-in-a-birthday-video": entry(
    "What to Say in a Birthday Video | Six Scripts",
    "Find six short recording ideas, from a funny sibling message to a quiet thank-you for a parent. Turn an everyday detail into your own words.",
    "Birthday message guide",
  ),
  "/help": entry(
    "Birthday Film Help | Recording, Playback and Downloads",
    "Get a draft back, check the audio, handle late messages and rehearse offline playback before a party.",
    "Help",
  ),
  "/privacy": entry(
    "Family Film Privacy, Storage and Deletion",
    "See who can access photos, when drafts expire, how to revoke a gift and how to permanently delete a film.",
    "Privacy",
  ),
};
const germanRoutes: Record<string, PageInfo> = {
  "/": entry(
    "Persönliche Dokumentarfilme für deine Familie",
    "Mach aus Familienfotos, Erinnerungen und Sprachnachrichten einen persönlichen Film. Ein Geschenk zum Geburtstag, zum Hochzeitstag oder einfach für deine Liebsten.",
    "Startseite",
  ),
  "/60th-birthday-video": entry(
    "Video zum 60. Geburtstag für Mama oder Papa",
    "Gestalte aus Familienfotos und Sprachnachrichten ein Geschenk zum 60. Geburtstag. Die ersten 15 Sekunden kannst du kostenlos ansehen.",
    "Video zum 60. Geburtstag",
  ),
  "/birthday-video-maker": entry(
    "Geburtstagsvideo mit Fotos und Sprachnachrichten erstellen",
    "Beginne mit einem Foto. Erzähl die Geschichte selbst oder sammle Grüße von der Familie. Nach der Vorschau entscheidest du, wen du einlädst.",
    "Geburtstagsvideo erstellen",
  ),
  [samplePath]: entry(
    "Der lange Heimweg | Ein Geburtstagsfilm in 15 Sekunden",
    "Sieh dir das Filmgeschenk einer Tochter an ihren Vater an. Die fiktive Geschichte zeigt, wie aus einer Erinnerung und einem Satz ein Film wird.",
    "Der lange Heimweg",
  ),
  "/pricing": entry(
    "Preise und Änderungen für deinen Familienfilm",
    "Sieh dir die ersten 15 Sekunden kostenlos an. Zum Familienfilm gehören ein privater Geschenklink und der Film zum Herunterladen. Kein Abo.",
    "Preise",
  ),
  "/tools/birthday-video-planner": entry(
    "Kostenloser Planer für die Länge deines Geburtstagsvideos",
    "Berechne die Filmlänge mit Fotos und Sprachaufnahmen. Drucke deinen Plan aus oder nimm ihn direkt mit ins Studio. Ganz ohne Anmeldung.",
    "Film planen",
  ),
  "/guides/what-to-say-in-a-birthday-video": entry(
    "Was sage ich im Geburtstagsvideo? Sechs Beispiele",
    "Sechs kurze Ideen vom lustigen Gruß unter Geschwistern bis zum leisen Danke an deine Eltern. Finde eigene Worte für eine kleine Erinnerung.",
    "Geburtstagsgrüße",
  ),
  "/help": entry(
    "Hilfe zu Aufnahme, Wiedergabe und Download",
    "Finde deinen Entwurf wieder, prüfe den Ton, ergänze späte Grüße und teste die Wiedergabe ohne Internet vor der Feier.",
    "Hilfe",
  ),
  "/privacy": entry(
    "Datenschutz, Speicherfristen und Löschung",
    "Erfahre, wer deine Familienfotos sehen darf, wann dein Entwurf abläuft und wie du einen Geschenklink sperrst oder deinen Film löschst.",
    "Datenschutz",
  ),
};
export function pageInfo(path: string, locale: Locale) {
  return (locale.startsWith("de") ? germanRoutes : routes)[path];
}
export const indexing =
  process.env.VERCEL_ENV !== "preview" && process.env.REEL_STAGE !== "staging";
export function meta(path: string, locale: Locale = "en-US"): Metadata {
  const v = pageInfo(path, locale),
    title = path === "/" ? brand + " | " + v.title : v.title + " | " + brand;
  return {
    title,
    description: v.description,
    alternates: alternates(path, locale),
    robots: { index: indexing, follow: indexing },
    openGraph: {
      url: origin + localizedPath(path, locale),
      title,
      siteName: brand,
      description: v.description,
      locale: locale.replace("-", "_"),
      type: "website",
      images: [
        {
          url: origin + brandConfig.social,
          width: 1200,
          height: 630,
          alt:
            brand +
            " · " +
            (locale.startsWith("de")
              ? "Vater und Tochter auf der Heimfahrt nach dem Training, fiktives Beispiel"
              : "A fictional father and daughter in the car after practice"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: v.description,
      images: [origin + brandConfig.social],
    },
  };
}
function sale(tier: (typeof enabled)[number], locale: Locale) {
  const { amount, currency } = quote({ tier, market: "US" });
  return {
    "@type": "Offer",
    url: origin + localizedPath("/pricing", locale),
    price: (amount / 100).toFixed(2),
    priceCurrency: currency.toUpperCase(),
    seller: { "@id": origin + "/#organization" },
  };
}
export function schema(path: string, locale: Locale = "en-US") {
  const v = pageInfo(path, locale),
    de = locale.startsWith("de"),
    url = origin + localizedPath(path, locale),
    home = origin + localizedPath("/", locale);
  const data: object[] = [];
  if (path === "/") {
    const publisher = { "@id": origin + "/#organization" };
    data.push(
      {
        "@type": "Organization",
        ...publisher,
        name: brand,
        url: origin + "/",
        logo: origin + brandConfig.logo,
      },
      {
        "@type": "WebSite",
        "@id": origin + "/#website",
        name: brand,
        url: origin + "/",
        publisher,
        inLanguage: ["en", "de"],
      },
      {
        "@type": "SoftwareApplication",
        "@id": origin + "/#studio",
        name: brand,
        url: home,
        publisher,
        description: v.description,
        applicationCategory: "MultimediaApplication",
        operatingSystem: de ? "Webbrowser" : "Web browser",
        inLanguage: ["en", "de"],
        ...(!proposedPricing && { offers: sale("family", locale) }),
      },
    );
  } else
    data.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: de ? "Startseite" : "Home",
          item: home,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: v.label,
          item: url,
        },
      ],
    });
  if (path === "/pricing" && !proposedPricing) {
    for (const tier of enabled) {
      const name = planName(offers[tier].name, locale);
      data.push({
        "@type": "Product",
        "@id": url + "#" + tier,
        name: brand + " · " + name,
        brand: { "@type": "Brand", name: brand },
        image: origin + brandConfig.social,
        description:
          name +
          " · " +
          offers[tier].min +
          "–" +
          offers[tier].max +
          (de ? " Fotos" : " photographs") +
          " · " +
          offers[tier].height +
          "p MP4",
        offers: sale(tier, locale),
      });
    }
  }
  if (path === "/help")
    data.push({
      "@type": "FAQPage",
      url,
      inLanguage: locale,
      mainEntity: answers(locale).map(({ title, answer }) => ({
        "@type": "Question",
        name: title,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    });
  if (path === samplePath)
    data.push({
      "@type": "VideoObject",
      publisher: { "@id": origin + "/#organization" },
      name: v.label,
      description: v.description,
      thumbnailUrl: [origin + "/stills/cover-1536.webp"],
      uploadDate: "2026-12-16T18:25:00Z",
      duration: "PT15S",
      contentUrl:
        origin + (de ? "/films/the-long-way-home.de.mp4" : "/long-way.mp4"),
      inLanguage: locale,
      hasPart: (de
        ? ["Nach dem Training", "Die Frage", "Papas Antwort"]
        : ["After practice", "The question", "Dad’s answer"]
      ).map((name, i) => ({
        "@type": "Clip",
        name,
        startOffset: [0, 5, 9][i],
        endOffset: [5, 9, 15][i],
        url: url + "#t" + [0, 5, 9][i],
      })),
    });
  return { "@context": "https://schema.org", "@graph": data };
}
export function robotsFor(open: boolean, training: boolean) {
  const disallow = [
    "/api/",
    "/measurement",
    ...privatePaths,
    ...privatePaths.map((p) => localizedPath(p, "de-DE")),
    "/storage/",
    "/checkout",
    "/preview",
    "/dashboard",
    "/tests/",
  ];
  return open
    ? [
        {
          userAgent: ["*", "Googlebot", "Bingbot", "OAI-SearchBot"],
          allow: "/",
          disallow,
        },
        {
          userAgent: "GPTBot",
          allow: training ? "/" : undefined,
          disallow: training ? disallow : "/",
        },
      ]
    : [{ userAgent: "*", disallow: "/", allow: undefined }];
}
