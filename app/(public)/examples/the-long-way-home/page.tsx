import { serverLocale } from "@/lib/server-locale";
import { meta } from "@/lib/search";
import { Content } from "@/app/(public)/content";
const path = "/examples/the-long-way-home";
export async function generateMetadata() {
  return meta(path, (await serverLocale()).locale);
}
export default function Page() {
  return <Content path={path} />;
}
