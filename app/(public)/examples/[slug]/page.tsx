import { brandConfig } from "@/lib/brand";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { serverLocale } from "@/lib/server-locale";
import { films, storyData } from "@/lib/films";
import { origin } from "@/lib/catalog";
import { Player } from "../../interactive";
import { Start } from "@/app/ui";
import { Trail, publication } from "../../editorial";
import "../../showcase.css";
type Props = { params: Promise<{ slug: string }> };
async function load({ params }: Props) {
  const { slug } = await params;
  const loc = await serverLocale(),
    { de } = loc;
  const full = slug === "the-saturday-bus";
  const f = films.find((f) => f.slug === slug);
  if (!f && !full) notFound();
  const part = storyData(f || films[0], de);
  const base = "/films/" + slug + "." + part.lang;
  const data = !full
    ? part
    : {
        ...part,
        title: de ? "Der Samstagsbus" : "The Saturday Bus",
        description: de
          ? "Eine Tochter erinnert sich an die Samstage mit Papa. Vom ersten Fahrrad bis zum letzten Tanz auf der Geburtstagsfeier."
          : "A daughter remembers Saturdays with Dad, from learning to ride a bike to the last dance at the birthday party.",
        video: base + ".mp4",
        poster: "/stills/6.webp",
        captions: base + ".vtt",
        path: "/examples/" + slug,
        template: "/studio?occasion=birthday",
      };
  return { loc, f, data, full };
}
export async function generateMetadata(props: Props) {
  const { loc, data } = await load(props);
  return publication(
    data.path,
    data.title,
    data.description,
    loc.locale,
    data.poster,
  );
}
export default async function Example(props: Props) {
  const {
    loc: { de, locale, href },
    f,
    data: s,
    full,
  } = await load(props);
  const rows = (await readFile("public" + s.captions, "utf8"))
    .replaceAll("\r", "")
    .trim()
    .split("\n\n")
    .slice(1)
    .map((c) => ({
      time: c.slice(3, 8),
      line: c.split("\n").slice(1).join(" "),
    }));
  const structured = {
    "@type": "VideoObject",
    publisher: { "@id": origin + "/#organization" },
    name: s.title,
    description: s.description,
    thumbnailUrl: [origin + s.poster],
    uploadDate: "2026-12-17",
    contentUrl: origin + s.video,
    duration: full ? "PT1M32S" : "PT15S",
    inLanguage: locale,
    transcript: rows.map((c) => c.line).join(" "),
  };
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
          <video
            style={{ width: "100%", borderRadius: 18, aspectRatio: "16/9" }}
            playsInline
            controls
            preload="none"
            src={s.video}
            poster={s.poster}
          >
            <track kind="captions" src={s.captions} srcLang={s.lang} />
          </video>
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
        {full && (
          <>
            <p className="mt-4">{s.description}</p>
            <p>
              {de
                ? "00:00 · Der Kombi　00:15 · Was ich von dir gelernt habe　01:18 · Die Zeit mit dir"
                : "00:00 · The station wagon　00:15 · What you taught me　01:18 · Time with you"}
            </p>
          </>
        )}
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
        {rows.map((c, i) => (
          <div className="listRow" key={c.time}>
            {full ? <span>{c.time}</span> : <a href={"#t" + i * 5}>{c.time}</a>}
            <p>{c.line}</p>
          </div>
        ))}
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
