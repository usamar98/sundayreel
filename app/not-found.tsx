import { serverLocale } from "@/lib/server-locale";
import { Logo } from "./ui";
export default async function Missing() {
  const { de, href } = await serverLocale();
  return (
    <main className="wrap section">
      <Logo />
      <h1 className="mt-16">
        {de ? "Seite nicht gefunden." : "Page not found."}
      </h1>
      <p>
        <a href={href("/")}>{de ? "Zur Startseite" : "Return home"}</a>{" "}
        {de ? "oder" : "or"}{" "}
        <a href={href("/studio#resume")}>
          {de ? "deinen Film finden" : "find your film"}
        </a>
        .
      </p>
    </main>
  );
}
