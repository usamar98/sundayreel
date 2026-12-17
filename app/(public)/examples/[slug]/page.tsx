import { brandConfig } from "@/lib/brand";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { serverLocale } from "@/lib/server-locale";
import { videoObject, watchFilm } from "@/lib/public-films";
import { filmNotes } from "@/lib/film-notes";
import { guides } from "@/lib/guides";
import { Documentary, Player } from "../../interactive";
import { Start } from "@/app/ui";
import { Trail, publication } from "../../editorial";
import "../../showcase.css";
type Props = { params: Promise<{ slug: string }> };
async function load({ params }: Props) {
  const { slug } = await params;
  const loc = await serverLocale();
  const watch = watchFilm("/examples/" + slug, loc.de);
  if (!watch) notFound();
  return { loc, watch };
}
export async function generateMetadata(props: Props) {
  const {
    loc,
    watch: { data },
  } = await load(props);
  return publication(
    data.path,
    data.title + " · " + data.label,
    data.description,
    loc.locale,
    data.poster,
    data.posterAlt,
  );
}
export default async function Example(props: Props) {
  const {
    loc: { de, locale, href },
    watch,
  } = await load(props);
  const { film: f, data: s, full, chapters } = watch;
  const note = filmNotes[s.slug];
  const rows = (await readFile("public" + s.captions, "utf8"))
    .replaceAll("\r", "")
    .trim()
    .split("\n\n")
    .slice(1)
    .map((c) => {
      const time = c.slice(3, 8);
      const [mm, ss] = time.split(":").map(Number);
      return {
        time,
        offset: mm * 60 + ss,
        line: c.split("\n").slice(1).join(" "),
      };
    });
  const structured = videoObject(
    watch,
    locale,
    rows.map((c) => c.line).join(" "),
  );
  return (
    <>
      <Trail
        locale={locale}
        path={s.path}
        label={s.title}
        extra={[structured]}
      />
      <div className="wrap content">
        <div className="eyebrow">
          {full
            ? de
              ? "Ganzer Film · 1:32"
              : "Full documentary · 1:32"
            : s.label + " · 0:15"}
        </div>
        <h1>{s.title}</h1>
        {full ? (
          <Documentary
            title={s.title}
            poster={s.poster}
            src={s.video}
            captions={s.captions}
            chapters={chapters}
          />
        ) : (
          <div className="two featureFilm">
            <Player full film={f} />
            <article>
              <p>{s.description}</p>
              <h2>{s.question}</h2>
              <Start
                path={s.template}
                label={
                  de ? "Ähnlichen Film erstellen" : "Create something similar"
                }
              />
              <div className="row mt-4">
                <a className="inlineLink" href={href(s.template + "&sample=1")}>
                  {de ? "Eine Kopie bearbeiten" : "Try editing a copy"}
                </a>
                <a
                  className="inlineLink"
                  href={href(
                    "/examples/memory-book" +
                      (f?.category === 2 ? "?story=kitchen-dance" : ""),
                  )}
                >
                  {de ? "Erinnerungsbuch entdecken" : "Explore a memory book"}
                </a>
              </div>
            </article>
          </div>
        )}
        {full && <p className="mt-4">{s.description}</p>}
        <p>
          <small>
            {de
              ? "Fiktives Beispiel mit KI-generierten Fotos, eigener Instrumentalmusik und eingeblendeten Texten."
              : "Fictional example with AI-generated photographs, original instrumental music and onscreen captions."}{" "}
            <a
              className="inlineLink"
              download={
                brandConfig.filePrefix + "-" + s.captions.split("/").pop()
              }
              href={s.captions}
            >
              {de ? "Untertitel herunterladen" : "Download captions"}
            </a>
          </small>
        </p>
        <h2>{de ? "Text mit Zeitangaben" : "Timed transcript"}</h2>
        {rows.map((c) => (
          <div className="listRow" key={c.time}>
            <a href={"#t" + c.offset}>{c.time}</a>
            <p>{c.line}</p>
          </div>
        ))}
        <section className="copy" aria-labelledby="story-idea">
          <h2 id="story-idea">
            {de ? "Eine Idee für deinen Film" : "An idea for your own film"}
          </h2>
          <p>{de ? note.de : note.en}</p>
          <a className="inlineLink" href={href("/" + note.guide)}>
            {guides[note.guide].title[de ? 1 : 0]} →
          </a>
        </section>
        <div className="row mt-8">
          <Start
            path={s.template}
            label={de ? "Kostenlos ausprobieren" : "Create my free preview"}
          />
          <a href={href("/examples")}>
            {de ? "Alle Beispiele" : "All examples"} →
          </a>
        </div>
      </div>
    </>
  );
}
