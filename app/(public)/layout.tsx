import "../studio/studio.css";
import "./search.css";
import { Header, PrivacyChoice } from "./interactive";
import { Logo } from "../ui";
export default function Public({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <footer>
        <div className="wrap">
          <Logo />
          <nav>
            <a href="/birthday-video-maker">Birthday video maker</a>
            <a href="/60th-birthday-video">60th birthday film</a>
            <a href="/tools/birthday-video-planner">Film planner</a>
            <a href="/guides/what-to-say-in-a-birthday-video">Message ideas</a>
            <a href="/help">Help</a>
            <a href="/privacy">Privacy</a>
          </nav>
          <PrivacyChoice />
        </div>
      </footer>
    </>
  );
}
