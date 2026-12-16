import { Home } from "../home";
import { meta } from "@/lib/search";
import { Structure } from "../structure";
export const metadata = meta("/60th-birthday-video");
export default function Page() {
  return (
    <>
      <Home sixty />
      <Structure path="/60th-birthday-video" />
    </>
  );
}
