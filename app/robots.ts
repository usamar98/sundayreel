import { robotsFor, indexing } from "@/lib/search";
import { origin } from "@/lib/catalog";
export default function robots() {
  return {
    rules: robotsFor(indexing, process.env.ALLOW_TRAINING === "1"),
    sitemap: indexing ? origin + "/sitemap.xml" : undefined,
  };
}
