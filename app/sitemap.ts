import { routes, indexing } from "@/lib/search";
import { origin } from "@/lib/catalog";
import { alternates } from "@/lib/locales";
import { newPublicPaths } from "@/lib/new-routes";
export default function sitemap() {
  if (!indexing) return [];
  return Array.from(
    new Set([...Object.keys(routes), ...newPublicPaths]),
  ).flatMap((path) => {
    const { languages } = alternates(path);
    return Array.from(new Set(Object.values(languages)))
      .filter((url) => url.startsWith(origin + "/"))
      .map((url) => ({
        url,
        lastModified: routes[path]?.modified ?? "2026-12-17",
        alternates: { languages },
      }));
  });
}
