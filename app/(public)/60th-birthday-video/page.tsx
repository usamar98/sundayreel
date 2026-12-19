import { serverLocale } from "@/lib/server-locale";
import { BirthdayHome } from "../home";
import { meta } from "@/lib/search";
import { Structure } from "../structure";
export async function generateMetadata() {
  return meta("/60th-birthday-video", (await serverLocale()).locale);
}
export default function Page() {
  return (
    <>
      <BirthdayHome />
      <Structure path="/60th-birthday-video" />
    </>
  );
}
