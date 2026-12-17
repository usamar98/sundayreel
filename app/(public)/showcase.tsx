"use client";
import { useSyncExternalStore } from "react";
import { LockKeyhole } from "lucide-react";
import { categories, films, storyData, shot, type Story } from "@/lib/films";
import { price, cinemaPricing, defaultMarket } from "@/lib/catalog";
import { useLocale } from "../locale";
import { Start } from "../ui";
import { Player, PlayLink } from "./interactive";
import "./showcase.css";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("reel-example", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("reel-example", update);
  };
}
function useFilm() {
  const slug = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(location.search).get("story"),
    () => null,
  );
  return films.find((f) => f.slug === slug) ?? films[0];
}
function choose(f: Story) {
  const url = new URL(location.href);
  url.searchParams.set("story", f.slug);
  history.pushState(null, "", url);
  window.dispatchEvent(new Event("reel-example"));
}
function Picker({ current }: { current: Story }) {
  const { de } = useLocale();
  const i = de ? 1 : 0;
  return (
    <label className="filmPicker">
      {categories[current.category][i]} ⌄
      <select
        aria-label={de ? "Beispiel wählen" : "Choose an example"}
        value={current.slug}
        onChange={(e) => choose(films.find((f) => f.slug === e.target.value)!)}
      >
        {categories.map((cat, n) => (
          <optgroup key={n} label={cat[i]}>
            {films
              .filter((f) => f.category === n)
              .map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.title[i]}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
export function HeroFilm({ path }: { path: string }) {
  const { de, t, locale } = useLocale(),
    film = useFilm();
  return (
    <>
      <Player key={film.slug} film={film} picker={<Picker current={film} />} />
      <div className="actions">
        <div className="row">
          <Start
            path={film === films[0] ? path : storyData(film, de).template}
          />
          <PlayLink other={film !== films[0]} />
        </div>
        <div className="fine">
          <LockKeyhole size={15} />
          {t("Private")} <b>·</b> {t("No card needed")} <b>·</b>{" "}
          <a href="#prices">
            {cinemaPricing
              ? (de ? "Ab " : "From ") +
                price("short", defaultMarket(locale), locale) +
                " ↘"
              : price("family", "US", locale) +
                " " +
                t("once for digital delivery")}
          </a>
        </div>
      </div>
    </>
  );
}
export function Featured({ children }: { children: React.ReactNode }) {
  const f = useFilm(),
    { de, href } = useLocale(),
    s = storyData(f, de);
  return (
    <>
      <div className="wrap bookLinks">
        <a href={href("/examples")}>
          {de ? "Alle Filmbeispiele" : "Explore all films"} ↗
        </a>
        <a
          href={href(
            "/examples/memory-book" +
              (f === films[2] ? "?story=kitchen-dance" : ""),
          )}
        >
          {de ? "Erinnerungsbuch entdecken" : "Explore a memory book"} ↗
        </a>
      </div>
      {f === films[0] ? (
        children
      ) : (
        <section className="wrap section two" id="scene">
          <div className="printPhoto">
            <img src={shot(f.slug, 1)} alt={s.description} loading="lazy" />
            <span>{s.title}</span>
          </div>
          <article>
            <div className="eyebrow">{s.label}</div>
            <h2>{s.title}</h2>
            <p>{s.description}</p>
            <blockquote>{s.question}</blockquote>
            <a className="inlineLink" href={href(s.path)}>
              {de ? "Geschichte ansehen" : "Watch example"} ↗
            </a>
          </article>
        </section>
      )}
    </>
  );
}
export function Gallery() {
  const { de, href } = useLocale(),
    f = useFilm(),
    s = storyData(f, de);
  return (
    <>
      <nav className="filmChapters" aria-label={de ? "Anlass" : "Occasion"}>
        {categories.map((c, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={f.category === i}
            onClick={() => choose(films.find((f) => f.category === i)!)}
          >
            {c[de ? 1 : 0]}
          </button>
        ))}
      </nav>
      <div className="two featureFilm">
        <Player key={f.slug} film={f} full />
        <article aria-live="polite">
          <div className="eyebrow">{s.label}</div>
          <h2>{s.title}</h2>
          <p>{s.description}</p>
          <p>
            <em>{s.question}</em>
          </p>
          <Start
            path={s.template}
            label={de ? "Ähnlichen Film erstellen" : "Create something similar"}
          />
          <div className="row mt-4">
            <a className="inlineLink" href={href(s.path)}>
              {de ? "Beispiel ansehen" : "Watch example"} ↗
            </a>
            <a
              className="inlineLink"
              href={href(
                "/examples/memory-book" +
                  (f.category === 2 ? "?story=kitchen-dance" : ""),
              )}
            >
              {de ? "Erinnerungsbuch entdecken" : "Explore memory book"} ↗
            </a>
          </div>
        </article>
      </div>
      <div className="reelIndex">
        {films.map((f) => {
          const story = storyData(f, de);
          return (
            <a key={f.slug} href={href(story.path)}>
              <img
                alt={story.posterAlt}
                loading="lazy"
                src={story.poster}
                width={526}
                height={345}
              />
              <small>{story.label} · 0:15</small>
              <h3>{story.title}</h3>
            </a>
          );
        })}
      </div>
    </>
  );
}
