import { answers } from "./answers";
import { brandConfig } from "./brand";
import { videoObject, watchFilm } from "./public-films";
import { defaultMarket, planName, enabled, offers, quote, filmDurations } from "./pricing";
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
};
const entry = (
  title: string,
  description: string,
  label: string,
): PageInfo => ({ title, description, label });
export const routes: Record<string, PageInfo> = {
  "/": entry(
    "Personalized Family Documentary Films",
    "Turn photos and voice notes into a private family film. Preview 15 seconds free, explore an interactive memory book and give a birthday or anniversary gift.",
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
    "Family Film Pricing, Downloads and Revisions",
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
    "Family Film and Memory Book Help",
    "Find your draft, invite relatives, add photos and voice notes, check your free preview and play your private gift offline.",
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
    "Erstelle aus Fotos und Sprachnachrichten einen privaten Familienfilm. Entdecke das interaktive Erinnerungsbuch und teste die ersten 15 Sekunden kostenlos.",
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
    "Hilfe zu Familienfilm und Erinnerungsbuch",
    "Finde deinen Entwurf, lade Verwandte ein und füge Fotos und Sprachnachrichten hinzu. Erfahre, wie du die Vorschau prüfst und den Film offline abspielst.",
    "Hilfe",
  ),
  "/privacy": entry(
    "Datenschutz, Speicherfristen und Löschung",
    "Erfahre, wer deine Familienfotos sehen darf, wann dein Entwurf abläuft und wie du einen Geschenklink sperrst oder deinen Film löschst.",
    "Datenschutz",
  ),
};
export function pageInfo(path: string, locale: Locale) {
  const de = locale.startsWith("de");
  const info = (de ? germanRoutes : routes)[path];
  if (path !== "/pricing") return info;
  const startingPrice = price("short", defaultMarket(locale), locale);
  const lengths = new Intl.ListFormat(locale, { type: "disjunction" })
    .format(filmDurations.map(String));
  return {
    ...info,
    description: de
      ? `Vergleiche Familienfilme mit ${lengths} Sekunden ab ${startingPrice}. Die ersten 15 Sekunden sind kostenlos. Einmal bezahlen, als MP4 herunterladen.`
      : `Choose a family film of ${lengths} seconds from ${startingPrice}. Preview the first 15 seconds free. One payment includes a private gift link and an HD download.`,
  };
}
export function canIndex(env: NodeJS.ProcessEnv) {
  return (
    env.REEL_STAGE !== "staging" &&
    (!env.VERCEL_ENV || env.VERCEL_ENV === "production")
  );
}
export const indexing = canIndex(process.env);
export const publicRobots: Metadata["robots"] = indexing
  ? {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    }
  : { index: false, follow: false };

export function pageEntity(path: string, locale: Locale, name: string) {
  const url = origin + localizedPath(path, locale);
  const video = watchFilm(path, locale.startsWith("de"));
  return {
    "@type":
      path === "/examples"
        ? "CollectionPage"
        : path === "/help"
          ? "FAQPage"
          : "WebPage",
    "@id": url + "#page",
    url,
    name,
    inLanguage: locale,
    isPartOf: { "@id": origin + "/#website" },
    publisher: { "@id": origin + "/#organization" },
    ...(video && { mainEntity: { "@id": url + "#video" } }),
    ...(path === "/help" && {
      mainEntity: answers(locale).map(({ title, answer }) => ({
        "@type": "Question",
        name: title,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    }),
  };
}
export function meta(path: string, locale: Locale = "en-US"): Metadata {
  const v = pageInfo(path, locale),
    title = path === "/" ? brand + " | " + v.title : v.title + " | " + brand;
  const watch = watchFilm(path, locale.startsWith("de"));
  const image = origin + (watch?.data.poster ?? brandConfig.social);
  return {
    title,
    description: v.description,
    alternates: alternates(path, locale),
    robots: publicRobots,
    openGraph: {
      url: origin + localizedPath(path, locale),
      title,
      siteName: brand,
      description: v.description,
      locale: locale.replace("-", "_"),
      type: "website",
      images: [
        {
          url: image,
          ...(!watch && { width: 1200, height: 630 }),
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
      images: [image],
    },
  };
}
function sale(tier: (typeof enabled)[number], locale: Locale) {
  const { amount, currency } = quote({ tier, market: defaultMarket(locale) });
  return {
    "@type": "Offer",
    name: planName(offers[tier].name, locale),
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
  const data: object[] = [pageEntity(path, locale, v.title)];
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
        "@type": "Service",
        "@id": home + "#film-service",
        name: brand,
        url: home,
        provider: publisher,
        description: v.description,
        serviceType: de
          ? "Persönlicher Familienfilm"
          : "Personalized family documentary",
        offers: enabled.map((tier) => sale(tier, locale)),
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
  if (path === "/pricing") {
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
          offers[tier].to +
          (de ? " Sekunden · " : " seconds · ") +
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
  if (path === samplePath) {
    const watch = watchFilm(path, de)!;
    data.push(videoObject(watch, locale, watch.data.lines.join(" ")));
  }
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
          userAgent: [
            "*",
            "Googlebot",
            "Bingbot",
            "OAI-SearchBot",
            "Claude-SearchBot",
            "PerplexityBot",
          ],
          allow: "/",
          disallow,
        },
        {
          userAgent: [
            "GPTBot",
            "ClaudeBot",
            "CCBot",
            "Google-Extended",
            "Bytespider",
          ],
          allow: training ? "/" : undefined,
          disallow: training ? disallow : "/",
        },
      ]
    : [{ userAgent: "*", disallow: "/", allow: undefined }];
}
