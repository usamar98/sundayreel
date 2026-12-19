"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Captions,
  Film,
  LockKeyhole,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLocale } from "../locale";
import { categories, films, shot, storyData, type Story } from "@/lib/films";
import { clock, defaultMarket, price } from "@/lib/catalog";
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
      href={href(path)}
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
              fetchPriority="high"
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
                href={href(s.template)}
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

export function Opening() {
  const { t, de, href, locale } = useLocale(),
    film = useFilm();
  return (
    <section className="wrap opening">
      <div className="pitch">
        <div className="eyebrow">
          <Film size={16} />
          {t("Personalized family films", "Persönliche Familienfilme")}
        </div>
        <h1>
          {de ? (
            <>
              Mach aus euren Fotos einen Film, <em>der bleibt.</em>
            </>
          ) : (
            <>
              <span>Turn family photos</span> into a film they’ll{" "}
              <em>never forget.</em>
            </>
          )}
        </h1>
        <p>
          {t(
            "Choose one photo. Tell us the story behind it. Watch the first 15 seconds free.",
            "Wähle ein Foto und erzähl die Geschichte dahinter. Die ersten 15 Sekunden sind kostenlos.",
          )}
        </p>
        <div className="pitchActions" id="first-action">
          <StartPreview />
          <a
            className="plain fullMovie"
            href={href("/examples/the-saturday-bus")}
          >
            <span className="ring">
              <Play size={11} fill="currentColor" />
            </span>
            {t("Full film", "Ganzer Film")} · 1:32
          </a>
        </div>
        <div className="fine">
          <LockKeyhole size={14} />
          {t("Private")} · {t("No signup or card", "Ohne Konto oder Karte")} ·{" "}
          <a href="#prices">
            {de ? "Ab " : "From "}
            {price("short", defaultMarket(locale), locale)} ↘
          </a>
        </div>
      </div>
      <Screening key={film.slug + de} film={film} />
    </section>
  );
}

export function StripGallery() {
  const { de, href, t } = useLocale(),
    film = useFilm(),
    s = storyData(film, de);
  const rail = useRef<HTMLDivElement>(null),
    cats = useRef<HTMLElement>(null);
  const n = films.indexOf(film);
  useEffect(() => {
    for (const list of [rail.current, cats.current]) {
      const item = list?.querySelector<HTMLElement>("[aria-pressed=true]");
      if (!list || !item) continue;
      // Leave the first label intact when both family categories already fit.
      const fromStart =
        list === cats.current &&
        item.offsetLeft + item.offsetWidth <= list.clientWidth - 24;
      list.scrollTo({
        left: fromStart
          ? 0
          : item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2,
      });
    }
  }, [film]);
  function show(i: number) {
    choose(films[(i + films.length) % films.length]);
  }
  return (
    <section className="filmShelf" aria-label={t("Short films", "Kurzfilme")}>
      <div className="wrap shelfHead">
        <nav ref={cats} aria-label={t("Occasion", "Anlass")}>
          {categories.map((c, i) => (
            <button
              key={i}
              aria-pressed={film.category === i}
              onClick={() => {
                if (i !== film.category)
                  choose(films.find((f) => f.category === i)!);
              }}
            >
              {c[de ? 1 : 0]}
            </button>
          ))}
        </nav>
        <div className="railArrows">
          <a
            className="plain allFilms"
            href={href("/examples?story=" + film.slug)}
          >
            {t("All films", "Alle Filme")} <ArrowUpRight size={15} />
          </a>
          <button
            className="icon"
            aria-label={t("Previous film", "Vorheriger Film")}
            onClick={() => show(n - 1)}
          >
            <ArrowLeft size={19} />
          </button>
          <button
            className="icon"
            aria-label={t("Next film", "Nächster Film")}
            onClick={() => show(n + 1)}
          >
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
      <div
        className="reelTrack"
        ref={rail}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            const i =
              (n + (e.key === "ArrowLeft" ? -1 : 1) + films.length) %
              films.length;
            show(i);
            rail.current
              ?.querySelectorAll("button")
              [i].focus({ preventScroll: true });
          }
        }}
      >
        {films.map((f, i) => {
          const data = storyData(f, de);
          return (
            <button
              key={f.slug}
              onClick={() => choose(f)}
              aria-pressed={f === film}
              aria-controls="film"
              tabIndex={film === f ? 0 : -1}
            >
              <img
                loading="lazy"
                src={"/strip/" + data.slug + ".webp"}
                width={265}
                height={159}
                alt=""
              />
              <span>{data.title}</span>
              <small>{String(i + 1).padStart(2, "0")}A</small>
            </button>
          );
        })}
      </div>
      <div className="wrap shelfInfo">
        <div aria-live="polite">
          <div className="activeTitle">
            <a href={href(s.path)}>
              {s.title} <ArrowUpRight size={15} />
            </a>
            <a
              className="mobileArchive"
              href={href("/examples?story=" + film.slug)}
            >
              {t("All films", "Alle Filme")} <ArrowUpRight size={15} />
            </a>
          </div>{" "}
          <span>{s.description}</span>
        </div>
        <div className="row">
          <button
            className="plain"
            onClick={() => {
              const v = document.querySelector<HTMLVideoElement>("#film video");
              if (v) {
                v.scrollIntoView({ block: "center" });
                if (v.paused)
                  document
                    .querySelector<HTMLButtonElement>("#film .transport button")
                    ?.click();
              }
            }}
          >
            <Play size={14} fill="currentColor" />
            {t("Watch example", "Film ansehen")}
          </button>
          <a
            className="plain"
            href={href(s.template)}
            onClick={() => measure("landing_start")}
          >
            {t("Create something similar", "Ähnlichen Film erstellen")}{" "}
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
