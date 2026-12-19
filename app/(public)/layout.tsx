import { serverLocale } from "@/lib/server-locale";
import "../studio/studio.css";
import "./search.css";
import { Header, PrivacyChoice } from "./interactive";
import { Logo } from "../ui";
export default async function Public({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, href } = await serverLocale();
  return (
    <>
      <a className="skip" href="#main">
        {t("Skip to content")}
      </a>
      <Header />
      <main id="main">{children}</main>
      <footer>
        <div className="wrap">
          <Logo />
          <nav>
            <a href={href("/birthday-video-maker")}>
              {t("Birthday video maker")}
            </a>
            <a href={href("/60th-birthday-video")}>{t("60th birthday film")}</a>
            <a href={href("/tools/birthday-video-planner")}>
              {t("Film planner")}
            </a>
            <a href={href("/guides/what-to-say-in-a-birthday-video")}>
              {t("Message ideas")}
            </a>
            <a href={href("/examples")}>
              {t("Example films", "Beispielfilme")}
            </a>
            <a href={href("/digital-memory-book")}>
              {t("Memory book", "Erinnerungsbuch")}
            </a>
            <a href={href("/family-documentary-maker")}>
              {t("Family documentary", "Familienfilm")}
            </a>
            <a href={href("/pricing")}>{t("Pricing")}</a>
            <a href={href("/help")}>{t("Help")}</a>
            <a href={href("/privacy")}>{t("Privacy")}</a>
          </nav>
          <PrivacyChoice />
        </div>
      </footer>
    </>
  );
}
