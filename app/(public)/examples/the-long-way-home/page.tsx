import { meta } from "@/lib/search";
import { Content } from "@/app/(public)/content";
const path = "/examples/the-long-way-home";
export const metadata = meta(path);
export default function Page() {
  return <Content path={path} />;
}
