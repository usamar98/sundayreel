import { brand } from "@/lib/brand";
import { serverLocale } from "@/lib/server-locale";
import StudioApp from "./studio";
import { AdminLogin } from "./admin";
import { testMailbox } from "@/lib/admin-test";
import { auth } from "@/lib/auth";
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
export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const active = !!testMailbox();
  const hasAdminSession =
    active && !!(await auth("owner", false, "admin-test").catch(() => null));
  if ((await searchParams).admin === "1" && !hasAdminSession)
    return <AdminLogin active={active} />;
  return <StudioApp hasAdminSession={hasAdminSession} />;
}
