import { serverLocale } from "@/lib/server-locale";
import { meta } from "@/lib/search";
import { Content } from "@/app/(public)/content";
const path = "/guides/what-to-say-in-a-birthday-video";
export async function generateMetadata() {
  return meta(path, (await serverLocale()).locale);
}
export default function Page() {
  return <Content path={path} />;
}
