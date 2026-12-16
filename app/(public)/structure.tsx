import { serverLocale } from "@/lib/server-locale";
import { pageInfo, schema } from "@/lib/search";
export async function Structure({ path }: { path: string }) {
  const { locale, de, href } = await serverLocale();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema(path, locale)).replace(/</g, "\\u003c"),
        }}
      />
      {path !== "/" && (
        <nav
          aria-label={de ? "Seitenpfad" : "Breadcrumb"}
          className={
            "wrap crumb " + (path === "/60th-birthday-video" ? "sixty" : "")
          }
        >
          <a href={href("/")}>{de ? "Startseite" : "Home"}</a> /{" "}
          {pageInfo(path, locale).label}
        </nav>
      )}
    </>
  );
}
