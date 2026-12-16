import { routes, indexing } from "@/lib/search";
import { origin } from "@/lib/catalog";
export default function sitemap() {
  return indexing
    ? Object.entries(routes).map(([path, v]) => ({
        url: origin + path,
        lastModified: v.modified,
      }))
    : [];
}
