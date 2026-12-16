import { serverLocale } from "@/lib/server-locale";
import PrivateLink from "../private-link";
export async function generateMetadata() {
  return {
    title: (await serverLocale()).de
      ? "Ein persönliches Geschenk"
      : "A private gift",
    robots: { index: false, follow: false },
  };
}
export default function Gift() {
  return <PrivateLink scope="gift" />;
}
