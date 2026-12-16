import { brand } from "@/lib/brand";
import { serverLocale } from "@/lib/server-locale";
import PrivateLink from "../private-link";
export async function generateMetadata() {
  return {
    title:
      ((await serverLocale()).de
        ? "Eine persönliche Einladung"
        : "A private invitation") +
      " | " +
      brand,
    robots: { index: false, follow: false },
  };
}
export default function Invite() {
  return <PrivateLink scope="invite" />;
}
