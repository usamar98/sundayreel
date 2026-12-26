"use client";
import { usePathname } from "next/navigation";
import { englishPath } from "@/lib/locales";
import { LanguageSwitch, useLocale } from "@/app/locale";
import { useEffect, useState, useRef } from "react";
import {
  Play,
  Pause,
  Maximize,
  Volume2,
  VolumeX,
  Menu,
  X,
  FolderOpen,
  ArrowUpRight,
} from "lucide-react";
import { films, storyData, type Story } from "@/lib/films";
import { clock } from "@/lib/catalog";
import {
  measure,
  allowsMeasurement,
  trackPublicPage,
  setMeasurement,
  tracking,
} from "@/lib/client";
import { useStartPath, useStory } from "./story-choice";
import { Logo } from "../ui";
const links = [
  ["/#how", "How it works"],
  ["/examples", "Example films", "Beispielfilme"],
  ["/examples/memory-book", "Memory book", "Erinnerungsbuch"],
  ["/pricing", "Pricing"],
  ["/help", "Help"],
];
export function Header() {
  const { t, href: url } = useLocale();
  const home = englishPath(usePathname()) === "/";
  const start = useStartPath();
  const story = useStory();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    trackPublicPage();
  }, []);
  return (
    <>
      {home && (
        <a className="premiere" href={url("/examples/the-saturday-bus")}>
          <Play size={12} fill="currentColor" aria-hidden />
          {t(
            "Watch a complete family film",
            "Einen ganzen Familienfilm ansehen",
          )}{" "}
          · 1:32
          <ArrowUpRight size={15} aria-hidden />
        </a>
      )}
      <header className={home ? "mast wrap homeMast" : "mast wrap"}>
        <Logo />
        <nav className={open ? "show" : ""}>
          {links.map(([href, label, german]) => (
            <a
              key={href}
              href={url(
                story && ["/pricing", "/examples"].includes(href)
                  ? href + "?story=" + story.slug
                  : href,
              )}
              onClick={() => setOpen(false)}
            >
              {t(label, german)}
            </a>
          ))}
          <a className="mobileOnly" href={url("/studio#resume")}>
            {t("My films")}
          </a>
          <span className="mobileOnly">
            <LanguageSwitch />
          </span>
        </nav>
        <div className="headActions">
          <span className="desktopLanguage">
            <LanguageSwitch />
          </span>
          <a className="plain my" href={url("/studio#resume")}>
            <FolderOpen size={18} />
            {t("My films")}
          </a>
          <a
            className="btn dark small"
            href={url(start + (home ? "#guide" : ""))}
            onClick={() => measure("landing_start")}
          >
            {t("Start a film")} <ArrowUpRight size={17} />
          </a>
          <button
            className="mobileOnly icon"
            aria-label={t("Toggle menu")}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
    </>
  );
}
export function PrivacyChoice() {
  const { t } = useLocale();
  const [yes, set] = useState(false);
  useEffect(() => {
    const refresh = () => set(tracking().consent);
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={yes}
        onChange={(e) => {
          set(setMeasurement(e.target.checked && allowsMeasurement()));
        }}
      />{" "}
      {t("Allow optional analytics and ad measurement")}
    </label>
  );
}
export function Print() {
  const { t } = useLocale();
  return (
    <button className="btn dark" onClick={() => window.print()}>
      {t("Print this page")}
    </button>
  );
}
export function PlayLink({ other = false }: { other?: boolean }) {
  const { t } = useLocale();
  return (
    <button
      className="plain watch"
      onClick={() => {
        const v = document.querySelector("video");
        if (v) {
          v.scrollIntoView({ block: "center" });
          if (v.paused) void v.play();
          else v.pause();
        }
      }}
    >
      <span className="ring">
        <Play size={12} fill="currentColor" />
      </span>{" "}
      {other ? t("Watch example", "Beispiel ansehen") : t("Watch Dad’s film")}
    </button>
  );
}
export function Documentary({
  title,
  src,
  poster,
  captions,
  chapters,
}: {
  title: string;
  src: string;
  poster: string;
  captions: string;
  chapters: { name: string; start: number; end: number }[];
}) {
  const { de } = useLocale();
  const video = useRef<HTMLVideoElement>(null);
  const end = chapters[chapters.length - 1].end;
  useEffect(() => {
    const el = video.current!;
    function seek() {
      const raw =
        /^#t(\d+)$/.exec(location.hash)?.[1] ??
        new URLSearchParams(location.search).get("t");
      if (raw === null || !/^\d+$/.test(raw) || Number(raw) >= end) return;
      // An incoming chapter link cues the film without autoplaying sound.
      el.preload = "metadata";
      el.currentTime = Number(raw);
    }
    seek();
    window.addEventListener("hashchange", seek);
    window.addEventListener("popstate", seek);
    return () => {
      window.removeEventListener("hashchange", seek);
      window.removeEventListener("popstate", seek);
    };
  }, [end, src]);
  return (
    <>
      <video
        id="film"
        ref={video}
        aria-label={title}
        playsInline
        controls
        preload="none"
        style={{ width: "100%", borderRadius: 18, aspectRatio: "16/9" }}
        src={src}
        poster={poster}
        onPlay={() => measure("sample_play")}
        onEnded={() => measure("sample_complete")}
      >
        <track
          kind="captions"
          src={captions}
          srcLang={de ? "de" : "en"}
          label={de ? "Deutsch" : "English"}
        />
      </video>
      <nav
        className="row chapterLinks mt-4"
        aria-label={de ? "Filmkapitel" : "Film chapters"}
      >
        {chapters.map(({ start, name }) => (
          <a
            href={"?t=" + start}
            key={start}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                !video.current
              )
                return;
              event.preventDefault();
              const target = new URL(location.href);
              target.searchParams.set("t", String(start));
              target.hash = "";
              history.pushState(null, "", target);
              video.current.currentTime = start;
              void video.current.play().catch(() => video.current?.focus());
            }}
          >
            {clock(start)} · {name}
          </a>
        ))}
      </nav>
    </>
  );
}
export function Player({
  full = false,
  film = films[0],
  picker,
}: {
  full?: boolean;
  film?: Story;
  picker?: React.ReactNode;
}) {
  const { t, de } = useLocale();
  const data = storyData(film, de),
    dad = film.slug === "the-long-way-home";
  const video = useRef<HTMLVideoElement>(null);
  const [playing, play] = useState(false),
    [seconds, time] = useState(0),
    [silent, mute] = useState(false),
    [error, err] = useState(false);
  const [started, start] = useState(false);
  function toggle() {
    const v = video.current!;
    if (v.paused) void v.play().catch(() => err(true));
    else v.pause();
  }
  useEffect(() => {
    function seek() {
      const target = Number(location.hash.slice(2));
      if (
        location.hash.startsWith("#t") &&
        [0, 5, dad ? 9 : 10].includes(target) &&
        video.current
      ) {
        start(true);
        video.current.currentTime = target;
        void video.current.play().catch(() => {});
      }
    }
    seek();
    window.addEventListener("hashchange", seek);
    return () => window.removeEventListener("hashchange", seek);
  }, [dad]);
  return (
    <div
      className={"cinema " + (full ? "wide " : "") + (started ? "started" : "")}
      id="film"
    >
      <video
        ref={video}
        src={data.video}
        poster={full ? data.poster : undefined}
        preload="none"
        aria-label={
          data.title + " · " + t("Fictional example", "Fiktives Beispiel")
        }
        playsInline
        onClick={toggle}
        controls={started}
        onTimeUpdate={(e) => time(e.currentTarget.currentTime)}
        onPlay={() => {
          start(true);
          play(true);
          measure("sample_play");
        }}
        onPause={() => play(false)}
        onEnded={() => {
          measure("sample_complete");
          start(false);
          play(false);
          time(0);
        }}
      >
        <track
          src={data.captions}
          kind="captions"
          srcLang={data.lang}
          label={de ? "Deutsch" : "English"}
        />
      </video>
      {!started && (
        <>
          <picture>
            <source media="(max-width: 680px)" srcSet={data.poster} />
            <img
              alt={data.posterAlt}
              fetchPriority="high"
              width="1536"
              height="1024"
              src={dad ? "/stills/cover-1536.webp" : data.poster}
            />
          </picture>
          <div className="shade" />
          <span className="tag">
            <i />
            {dad && !de
              ? "Fictional example · AI voice"
              : t(
                  "Fictional example · AI photos",
                  "Fiktives Beispiel · KI-Fotos",
                )}
          </span>
          <button
            title={data.title}
            aria-label={(de ? "Abspielen · " : "Play ") + data.title}
            onClick={toggle}
            className="coverPlay"
          >
            <span>
              {playing ? <Pause /> : <Play fill="currentColor" size={29} />}
            </span>
          </button>
          <div className="playerFoot">
            <div className="filmName">
              <h2>{data.title}</h2>
              <p>{data.label}</p>
            </div>
            <div className="transport">
              <button
                className="icon"
                aria-label={t("Start example", "Beispiel starten")}
                onClick={toggle}
              >
                <Play size={16} fill="currentColor" />
              </button>
              <span>{clock(seconds)}</span>
              <input
                aria-label={t("Seek example", "Wiedergabeposition")}
                value={seconds}
                onChange={(e) => {
                  if (video.current) {
                    video.current.currentTime = Number(e.target.value);
                    toggle();
                  }
                }}
                type="range"
                min="0"
                max="15"
                step=".1"
              />
              <span>00:15</span>
              <button
                className="icon"
                aria-label={
                  silent
                    ? t("Turn sound on", "Ton einschalten")
                    : t("Mute", "Stummschalten")
                }
                onClick={() => {
                  video.current!.muted = !silent;
                  mute(!silent);
                }}
              >
                {silent ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </button>
              <button
                aria-label={t("Full screen", "Vollbild")}
                className="icon"
                onClick={() => {
                  const v = video.current! as HTMLVideoElement & {
                    webkitEnterFullscreen?(): void;
                  };
                  toggle();
                  if (v.requestFullscreen)
                    void v.requestFullscreen().catch(() => {});
                  else v.webkitEnterFullscreen?.();
                }}
              >
                <Maximize size={17} />
              </button>
            </div>
          </div>
        </>
      )}
      {!started && picker}
      {error && (
        <a className="fallback" href={data.video}>
          {t("Open the sample MP4", "Beispiel als MP4 öffnen")}
        </a>
      )}
    </div>
  );
}
