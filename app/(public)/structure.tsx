import { routes, schema } from "@/lib/search";
export function Structure({ path }: { path: string }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema(path)).replace(/</g, "\\u003c"),
        }}
      />
      {path !== "/" && (
        <nav
          aria-label="Breadcrumb"
          className={
            "wrap crumb " + (path === "/60th-birthday-video" ? "sixty" : "")
          }
        >
          <a href="/">Home</a> / {routes[path].label}
        </nav>
      )}
    </>
  );
}
