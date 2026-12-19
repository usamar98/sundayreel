import { serverLocale } from "@/lib/server-locale";
import { Landing } from "./landing";
import { meta } from "@/lib/search";
import { Structure } from "./structure";
export async function generateMetadata() {
  return meta("/", (await serverLocale()).locale);
}
export default function Page() {
  return (
    <>
      <Structure path="/" />
      <Landing />
    </>
  );
}
