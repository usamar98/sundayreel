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
): PageInfo => ({ title, description, label, modified: "2026-12-16" });
export const routes: Record<string, PageInfo> = {
  "/": entry(
    "Family Documentary Maker for Birthday Gifts",
    "Give them a birthday film only your family could make. Watch a fictional opening, then preview a private story from one photograph and a memory.",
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
export const indexing =
  process.env.VERCEL_ENV !== "preview" && process.env.REEL_STAGE !== "staging";
export function meta(path: string): Metadata {
  const v = routes[path],
    title = v.title + " | " + brand;
  return {
    title,
    description: v.description,
    alternates: { canonical: origin + path },
    robots: { index: indexing, follow: indexing },
    openGraph: {
      url: origin + path,
      title,
      siteName: brand,
      description: v.description,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: origin + "/stills/share.jpg",
          width: 1200,
          height: 630,
          alt: "A fictional father and daughter in the car after practice",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: v.description,
      images: [origin + "/stills/share.jpg"],
    },
  };
}
export function schema(path: string) {
  const v = routes[path];
  const data: object[] = [];
  if (path === "/") {
    data.push({ "@type": "WebSite", name: brand, url: origin + "/" });
    if (process.env.VERIFIED_BRAND === "1")
      data.push({
        "@type": "Organization",
        "@id": origin + "/#organization",
        name: brand,
        url: origin + "/",
      });
  } else
    data.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        {
          "@type": "ListItem",
          position: 2,
          name: v.label,
          item: origin + path,
        },
      ],
    });
  if (path === samplePath)
    data.push({
      "@type": "VideoObject",
      name: sampleTitle,
      description: v.description,
      thumbnailUrl: [origin + "/stills/cover-1536.webp"],
      uploadDate: "2026-12-16T18:25:00Z",
      duration: "PT15S",
      contentUrl: origin + "/long-way.mp4",
      inLanguage: "en-US",
      hasPart: ["After practice", "The question", "Dad’s answer"].map(
        (name, i) => ({
          "@type": "Clip",
          name,
          startOffset: [0, 5, 9][i],
          endOffset: [5, 9, 15][i],
          url: origin + path + "#t" + [0, 5, 9][i],
        }),
      ),
    });
  return { "@context": "https://schema.org", "@graph": data };
}
export function robotsFor(open: boolean, training: boolean) {
  const disallow = [
    "/api/",
    "/studio",
    "/resume",
    "/contribute",
    "/gift",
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
