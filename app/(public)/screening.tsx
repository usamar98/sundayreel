"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Captions,
  ChevronDown,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLocale } from "../locale";
import { categories, films, shot, storyData, type Story } from "@/lib/films";
import { StoryCard, StoryPreview } from "../story-preview";
import { clock } from "@/lib/catalog";
import { measure } from "@/lib/client";
import { choose, useFilm, useStartPath } from "./story-choice";
import { Picker } from "./showcase";

export function StartPreview({
  label,
  sticky = false,
  fallback,
}: {
  label?: string;
  sticky?: boolean;
  fallback?: string;
}) {
  const { href, t } = useLocale();
  const path = useStartPath(fallback);
  return (
    <a
      href={href(path + "#guide")}
      className="btn"
      onClick={() => measure(sticky ? "sticky_start" : "landing_start")}
    >
      {label ?? t("Preview my film free")}
      <ArrowRight size={19} />
    </a>
  );
}

function Screening({ film }: { film: Story }) {
  const { t, de, href } = useLocale();
  const s = storyData(film, de);
  const video = useRef<HTMLVideoElement>(null);
  const [mode, set] = useState<"poster" | "film" | "end">("poster");
  const [playing, play] = useState(false),
    [muted, mute] = useState(false),
    [seconds, time] = useState(0),
    [cc, captions] = useState(false),
    [failed, fail] = useState(false);
  const dad = film === films[0],
    square = !dad || de;
  const active = mode === "film";
  const fullLabel = t("Full screen", "Vollbild");
  function toggle() {
    const v = video.current!;
    if (!v.paused) {
      v.pause();
      return;
    }
    if (v.ended) v.currentTime = 0;
    void v.play().catch((e) => {
      if (e.name !== "AbortError") fail(true);
    });
  }
  function expand() {
    const v = video.current! as HTMLVideoElement & {
      webkitEnterFullscreen?(): void;
    };
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    if (!active) toggle();
    if (v.parentElement?.requestFullscreen)
      void v.parentElement
        .requestFullscreen()
        .catch(() => v.webkitEnterFullscreen?.());
    else v.webkitEnterFullscreen?.();
  }
  const replay = t("Replay", "Noch einmal");
  const label = playing
    ? t("Pause", "Pause")
    : mode === "end"
      ? replay
      : t("Play", "Abspielen");
  const action = dad
    ? t("Make one for Dad", "Für Papa gestalten")
    : film.category === 0
      ? t("Make one for Mom", "Für Mama gestalten")
      : film === films[2]
        ? t("Make one for them", "Für beide gestalten")
        : t("Create something similar", "Ähnlichen Film erstellen");
  return (
    <div
      className={
        "cinema screening " +
        (active ? "started " : "") +
        (square ? "squareFilm" : "")
      }
      id="film"
    >
      <video
        ref={video}
        playsInline
        preload="none"
        src={s.video}
        aria-label={s.title}
        muted={muted}
        onClick={toggle}
        onTimeUpdate={(e) => time(e.currentTarget.currentTime)}
        onError={() => fail(true)}
        onPlaying={() => {
          if (!active) measure("sample_play");
          set("film");
          play(true);
          fail(false);
        }}
        onPause={() => play(false)}
        onEnded={() => {
          measure("sample_complete");
          set("end");
          time(0);
          play(false);
        }}
      >
        {!square && (
          <track
            src={s.captions}
            kind="captions"
            srcLang={s.lang}
            label="English"
          />
        )}
      </video>
      {!active && (
        <>
          <picture>
            <source media="(max-width: 680px)" srcSet={s.poster} />
            <img
              src={dad ? "/stills/cover-1536.webp" : s.poster}
              width={1536}
              height={1024}
              alt={s.posterAlt}
              loading="lazy"
            />
          </picture>
          {mode === "poster" && (
            <div className="filmIntro" aria-hidden="true">
              {[0, 1, 2]
                .filter((i) => i !== (dad ? 2 : (film.poster ?? 0)))
                .map((i) => (
                  <img
                    src={
                      dad
                        ? "/strip/" + (i === 1 ? "meadow" : "duffel") + ".webp"
                        : shot(s.slug, i)
                    }
                    alt=""
                    key={i}
                    loading="lazy"
                    fetchPriority="low"
                  />
                ))}
            </div>
          )}
          <div className="shade" />
          <span className="tag">
            <i />
            {!square
              ? "Fictional film · AI voice"
              : t("Fictional film · AI photos", "Beispielfilm · KI-Fotos")}
          </span>
          <Picker current={film} />
          {mode === "end" ? (
            <div className="screenEnd">
              <a
                href={href(s.template + "#guide")}
                className="btn"
                onClick={() => measure("landing_start")}
              >
                {action} <ArrowRight size={17} />
              </a>
              <button className="plain" onClick={toggle}>
                <RotateCcw size={16} />
                {replay}
              </button>
            </div>
          ) : (
            <>
              <button
                className="coverPlay"
                aria-label={label + " " + s.title}
                onClick={toggle}
              >
                <span>
                  <Play size={26} fill="currentColor" />
                </span>
              </button>
              <div className="filmName">
                <h2>{s.title}</h2>
                <p>{s.label}</p>
              </div>
            </>
          )}
        </>
      )}
      <div className="transport">
        <button className="icon" onClick={toggle} aria-label={label}>
          {playing ? (
            <Pause size={17} />
          ) : (
            <Play fill="currentColor" size={16} />
          )}
        </button>
        <span>{clock(seconds)}</span>
        <input
          aria-label={t("Seek example", "Wiedergabeposition")}
          type="range"
          min="0"
          max="15"
          step=".1"
          value={seconds}
          onChange={(e) => {
            const v = video.current!;
            v.currentTime = Number(e.target.value);
            if (!active) toggle();
          }}
        />
        <span>00:15</span>
        {active && !square && (
          <button
            className="icon"
            aria-label={t("Captions", "Untertitel")}
            aria-pressed={cc}
            onClick={() => {
              video.current!.textTracks[0].mode = cc ? "hidden" : "showing";
              captions(!cc);
            }}
          >
            <Captions size={18} />
          </button>
        )}
        <button
          className="icon"
          onClick={() => mute(!muted)}
          aria-label={
            muted
              ? t("Turn sound on", "Ton einschalten")
              : t("Mute", "Stummschalten")
          }
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button className="icon" onClick={expand} aria-label={fullLabel}>
          <Maximize size={17} />
        </button>
      </div>
      {failed && (
        <a className="fallback" href={s.video}>
          {t("Open the sample MP4", "Beispiel als MP4 öffnen")}
        </a>
      )}
    </div>
  );
}

const highlights = [
  films[0],
  films[1],
  films[2],
  films[10],
  films[4],
  films[12],
];
export function StripGallery() {
  const { de, href, t } = useLocale(),
    film = useFilm(),
    s = storyData(film, de);
  const [category, filter] = useState<number | null>(null),
    [expanded, expand] = useState(false);
  const [preview, watch] = useState<Story>();
  const cats = useRef<HTMLElement>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const choices =
    category !== null
      ? films.filter((f) => f.category === category)
      : expanded
        ? [...highlights, ...films.filter((f) => !highlights.includes(f))]
        : highlights;
  const index = films.indexOf(film);
  useEffect(() => {
    const list = cats.current,
      button = list?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!list || !button) return;
    const fits =
      button.offsetLeft + button.offsetWidth <= list.clientWidth - 24;
    list.scrollTo({
      left: fits
        ? 0
        : button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2,
    });
  }, [category]);
  function selectCategory(i: number | null) {
    filter(i);
    if (i !== null && film.category !== i)
      choose(films.find((f) => f.category === i)!);
  }
  function changeScreening(step: number) {
    const next = films[(films.length + index + step) % films.length];
    choose(next);
    if (category !== null) filter(next.category);
  }
  return (
    <>
      <section
        className="filmShelf"
        id="stories"
        aria-label={t("Short films", "Kurzfilme")}
      >
        <div className="wrap">
          <div className="sectionTitle">
            <div className="eyebrow">
              {t("Story ideas", "Ideen für deinen Film")}
            </div>
            <h2>
              {t("Which story", "Welche Geschichte")}{" "}
              <em>{t("feels like yours?", "passt zu euch?")}</em>
            </h2>
            <p>
              {t(
                "Play a 15-second opening. Borrow the idea and tell it with your own photos and words.",
                "Sieh dir die ersten 15 Sekunden an. Erzähl die Geschichte mit deinen eigenen Fotos und Worten.",
              )}
            </p>
          </div>
          <div className="shelfHead">
            <nav ref={cats} aria-label={t("Occasion", "Anlass")}>
              <button
                aria-pressed={category === null}
                onClick={() => selectCategory(null)}
              >
                {t("All", "Alle")}
              </button>
              {categories.map((c, i) => (
                <button
                  key={i}
                  aria-pressed={category === i}
                  onClick={() => selectCategory(i)}
                >
                  {c[de ? 1 : 0]}
                </button>
              ))}
            </nav>
          </div>
          <div
            className="reelTrack"
            ref={shelf}
            id="film-choices"
            onKeyDown={(e) => {
              if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
              const buttons = Array.from(
                e.currentTarget.querySelectorAll("button"),
              );
              const n = buttons.indexOf(e.target as HTMLButtonElement);
              if (n < 0) return;
              e.preventDefault();
              buttons[
                (n + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) %
                  buttons.length
              ].focus();
            }}
          >
            {choices.map((f) => (
              <StoryCard
                key={f.slug}
                film={f}
                onPlay={() => {
                  choose(f);
                  watch(f);
                }}
              />
            ))}
          </div>
          <div className="galleryFoot">
            {category === null && (
              <button
                className="moreStories"
                aria-expanded={expanded}
                aria-controls="film-choices"
                onClick={() => {
                  if (expanded)
                    cats.current?.scrollIntoView({ block: "start" });
                  else
                    requestAnimationFrame(() =>
                      shelf.current
                        ?.querySelectorAll("button")
                        [highlights.length]?.focus(),
                    );
                  expand(!expanded);
                }}
              >
                {expanded
                  ? t("Fewer stories", "Weniger Geschichten")
                  : t(
                      "Show all " + films.length + " stories",
                      "Alle " + films.length + " Geschichten zeigen",
                    )}{" "}
                <ChevronDown size={17} />
              </button>
            )}
            <a
              className="plain allFilms"
              href={href("/examples?story=" + s.slug)}
            >
              {t("All films", "Alle Filme")}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        {preview && (
          <StoryPreview film={preview} onDismiss={() => watch(undefined)} />
        )}
      </section>
      <section className="featuredFilm">
        <div className="wrap featuredContent">
          <Screening key={film.slug + de} film={film} />
          <div className="shelfInfo">
            <div className="eyebrow">
              {t("Inside the story", "Die Geschichte dahinter")}
            </div>
            <div aria-live="polite">
              <blockquote>
                {s.lines[s.lines.length - 1].replaceAll("\n", " ")}
              </blockquote>
              <a className="filmCredit" href={href(s.path)}>
                {s.title} <ArrowUpRight size={15} />
              </a>
              <p>{s.description}</p>
            </div>
            <div className="railArrows">
              <button
                className="icon"
                aria-label={t("Previous film", "Vorheriger Film")}
                onClick={() => changeScreening(-1)}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                className="icon"
                aria-label={t("Next film", "Nächster Film")}
                onClick={() => changeScreening(1)}
              >
                <ArrowRight size={18} />
              </button>
              <button
                className="plain"
                onClick={() => {
                  const v =
                    document.querySelector<HTMLVideoElement>("#film video");
                  if (v) {
                    v.scrollIntoView({ block: "center" });
                    if (v.paused)
                      document
                        .querySelector<HTMLButtonElement>(
                          "#film .transport button",
                        )
                        ?.click();
                  }
                }}
              >
                <Play size={14} fill="currentColor" />
                {t("Watch example", "Film ansehen")}
              </button>
            </div>
            <a
              className="plain"
              href={href(s.template + "#guide")}
              onClick={() => measure("landing_start")}
            >
              {t("Create something similar", "Ähnlichen Film erstellen")}{" "}
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
