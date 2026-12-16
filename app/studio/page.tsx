import { brand } from "@/lib/brand";
import { serverLocale } from "@/lib/server-locale";
import StudioApp from "./studio";
import "./studio.css";
export async function generateMetadata() {
  return {
    title:
      ((await serverLocale()).de
        ? "Privates Filmstudio"
        : "Private film studio") +
      " | " +
      brand,
    robots: { index: false, follow: false },
  };
}
export default function Studio() {
  return <StudioApp />;
}
