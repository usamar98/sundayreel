import { notFound } from "next/navigation";
import { guides } from "@/lib/guides";
import { films, storyData } from "@/lib/films";
import { serverLocale } from "@/lib/server-locale";
import { main, price, defaultMarket, durationLabel } from "@/lib/catalog";
import { Start } from "@/app/ui";
import { Trail, publication } from "../editorial";
type Props = { params: Promise<{ subject: string }> };
async function article({ params }: Props) {
  const { subject } = await params;
  if (!Object.hasOwn(guides, subject)) notFound();
  const loc = await serverLocale(),
    i = loc.de ? 1 : 0,
    g = guides[subject];
  return {
    g,
    loc,
    i,
    s: storyData(films[g.film], loc.de),
    path: "/" + subject,
  };
}
export async function generateMetadata(props: Props) {
  const { g, i, s, path, loc } = await article(props);
  return publication(
    path,
    g.title[i],
    g.answer[i],
    loc.locale,
    s.poster,
    s.posterAlt,
  );
}
export default async function Guide(props: Props) {
  const {
    g,
    i,
    s,
    path,
    loc: { de, locale, href },
  } = await article(props);
  return (
    <>
      <Trail locale={locale} path={path} label={g.title[i]} />
      <article className="wrap content">
        <h1>{g.title[i]}</h1>
        <p className="intro">{g.answer[i]}</p>
        <div className="two">
          <a className="printPhoto" href={href(s.path)}>
            <img
              src={s.poster}
              width={760}
              height={500}
              fetchPriority="high"
              alt={s.posterAlt}
            />
            <span>▶ {s.title} · 0:15</span>
          </a>
          <div>
            <div className="eyebrow">
              {de ? "Eine Frage zum Einstieg" : "A question to start with"}
            </div>
            <h2 style={{ marginTop: 0 }}>{s.question}</h2>
            <p>{g.detail[i]}</p>
            <Start
              label={de ? "Kostenlos ausprobieren" : "Create my free preview"}
              path={
                films[g.film].occasion === g.occasion
                  ? s.template
                  : "/studio?occasion=" + g.occasion
              }
            />
          </div>
        </div>
        <h2 id="steps">{g.heading[i]}</h2>
        <ol className="storySteps">
          {g.steps[i].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <h2 id="check">{g.check[i]}</h2>
        <p>{g.advice[i]}</p>
        <p>
          {de
            ? "Die ersten 15 Sekunden sind kostenlos."
            : "Your first 15 seconds are free."}{" "}
          {de ? "Der Familienfilm dauert" : "The Family film runs"}{" "}
          {durationLabel(main)}{" "}
          {de ? "Sekunden. Einmalig" : "seconds. One payment of"}{" "}
          {price("family", defaultMarket(locale), locale)}.{" "}
          <a className="inlineLink" href={href("/pricing")}>
            {de ? "Ausgaben vergleichen" : "See editions"} →
          </a>
        </p>
        <div className="row mt-8">
          <a
            className="inlineLink"
            href={href(
              "/examples/memory-book" +
                (s.slug === "kitchen-dance" ? "?story=kitchen-dance" : ""),
            )}
          >
            {de ? "Erinnerungsbuch entdecken" : "Explore a memory book"} ↗
          </a>
          <a href={href("/" + g.related)}>{guides[g.related].title[i]} →</a>
          <a href={href("/examples")}>
            {de ? "Alle Filmbeispiele" : "Browse film examples"} →
          </a>
        </div>
      </article>
    </>
  );
}
