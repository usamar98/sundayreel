import { alternates, type Locale, localizedPath } from "@/lib/locales";
import { brand, origin } from "@/lib/catalog";
import { pageEntity, publicRobots } from "@/lib/search";
export function publication(
  path: string,
  title: string,
  description: string,
  locale: Locale,
  poster: string,
  alt = title,
) {
  const displayTitle = title + " | " + brand;
  const urls = alternates(path, locale);
  return {
    title: displayTitle,
    description,
    alternates: urls,
    robots: publicRobots,
    openGraph: {
      type: "website",
      siteName: brand,
      title: displayTitle,
      description,
      url: urls.canonical,
      locale: locale.replace("-", "_"),
      images: [{ url: origin + poster, alt }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: displayTitle,
      description,
      images: [origin + poster],
    },
  };
}
export function Trail({
  locale,
  path,
  label,
  extra = [],
  schemaOnly = false,
}: {
  locale: Locale;
  path: string;
  label: string;
  extra?: object[];
  schemaOnly?: boolean;
}) {
  const de = locale.startsWith("de"),
    home = de ? "Startseite" : "Home",
    url = localizedPath(path, locale),
    parent = path.startsWith("/examples/");
  const crumbs = [
    { name: home, url: localizedPath("/", locale) },
    ...(parent
      ? [
          {
            name: de ? "Beispiele" : "Examples",
            url: localizedPath("/examples", locale),
          },
        ]
      : []),
    { name: label, url },
  ];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      pageEntity(path, locale, label),
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: origin + c.url,
        })),
      },
      ...extra,
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
        }}
      />
      {!schemaOnly && (
        <nav
          className="wrap crumb"
          aria-label={de ? "Seitenpfad" : "Breadcrumb"}
        >
          {crumbs.map((c, i) =>
            i === crumbs.length - 1 ? (
              c.name
            ) : (
              <span key={c.url}>
                <a href={c.url}>{c.name}</a> /{" "}
              </span>
            ),
          )}
        </nav>
      )}
    </>
  );
}
