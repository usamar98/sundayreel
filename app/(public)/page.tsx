import { Home } from "./home";
import { meta } from "@/lib/search";
import { Structure } from "./structure";
export const metadata = meta("/");
export default function Page() {
  return (
    <>
      <Structure path="/" />
      <Home />
    </>
  );
}
