"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import {
  ArrowRight,
  CreditCard,
  Film,
  LockKeyhole,
  Pause,
  Play,
  Ticket,
} from "lucide-react";
import { useLocale } from "../locale";
import { films, storyData, type Story } from "@/lib/films";
import { defaultMarket, price } from "@/lib/catalog";
import { StoryPreview, scenePhoto } from "../story-preview";
import { choose } from "./story-choice";
import { StartPreview } from "./screening";
import "./opening.css";

// Space the different decades and colours apart around the moving row.
const lineup = [5, 6, 4, 10, 7, 2, 0, 11, 8, 3, 12, 1, 9].map(
  (index) => films[index],
);
function slot(index: number, offset: number) {
  const count = lineup.length;
  return index - offset - count * Math.round((index - offset) / count);
}
function FilmArc() {
  const { de, t } = useLocale();
  const [showing, watch] = useState<Story>();
  const [paused, pause] = useState(false);
  const [reduced, reduce] = useState(false);
  const [hover, hold] = useState(false);
  const start = Math.floor(lineup.length / 2);
  const position = useRef(start);
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(
    null,
  );
  function draw(center: number) {
    position.current = center;
    for (let i = 0; i < lineup.length; i++) {
      const button = strip.current?.children[i] as HTMLButtonElement;
      button.style.setProperty("--slot", slot(i, center).toFixed(4));
    }
  }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => reduce(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (
      paused ||
      hover ||
      showing ||
      reduced ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let previous = 0,
      id = 0;
    function advance(now: number) {
      if (previous && !drag.current)
        draw(position.current + Math.min(55, now - previous) / 4650);
      previous = now;
      id = requestAnimationFrame(advance);
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(id);
      previous = 0;
      if (entry.isIntersecting) id = requestAnimationFrame(advance);
    });
    observer.observe(strip.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(id);
    };
  }, [paused, hover, showing, reduced]);
  return (
    <>
      <div
        className="filmArc"
        ref={strip}
        role="group"
        aria-label={t("Play a family film", "Einen Familienfilm abspielen")}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") hold(true);
        }}
        onPointerLeave={() => {
          hold(false);
          drag.current = null;
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = {
            x: e.clientX,
            start: position.current,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const active = drag.current;
          if (!active) return;
          const dx = active.x - e.clientX;
          if (Math.abs(dx) < 7 && !active.moved) return;
          active.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          draw(
            active.start +
              dx / (e.currentTarget.children[0].clientWidth * 1.12),
          );
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const index = Array.from(e.currentTarget.children).indexOf(
              e.target as Element,
            );
            const next =
              (index + (e.key === "ArrowRight" ? 1 : -1) + lineup.length) %
              lineup.length;
            (e.currentTarget.children[next] as HTMLButtonElement).focus({
              preventScroll: true,
            });
          }
        }}
      >
        {lineup.map((film, i) => {
          const s = storyData(film, de);
          return (
            <button
              key={s.slug}
              type="button"
              className="arcScene"
              aria-label={t("Play ", "Abspielen · ") + s.title + " · 0:15"}
              aria-haspopup="dialog"
              style={{ "--slot": slot(i, start) } as CSSProperties}
              onFocus={(e) => {
                if (
                  !drag.current &&
                  e.currentTarget.matches(":focus-visible")
                ) {
                  pause(true);
                  draw(i);
                }
              }}
              onClick={() => {
                choose(film);
                watch(film);
              }}
            >
              <Image
                alt=""
                width={480}
                height={320}
                loading={Math.abs(i - start) <= 2 ? "eager" : "lazy"}
                sizes="(max-width: 650px) 360px, (max-width: 1600px) 410px, 26vw"
                draggable={false}
                src={scenePhoto(film)}
              />
              <span>
                <Play size={15} fill="currentColor" />
                {s.title}
              </span>
            </button>
          );
        })}
      </div>
      {!reduced && (
        <button
          type="button"
          className="pauseArc"
          onClick={() => pause(!paused)}
        >
          {paused ? (
            <Play size={12} fill="currentColor" />
          ) : (
            <Pause size={12} fill="currentColor" />
          )}
          {paused
            ? t("Resume motion", "Weiterbewegen")
            : t("Pause motion", "Bewegung anhalten")}
        </button>
      )}
      {showing && (
        <StoryPreview film={showing} onDismiss={() => watch(undefined)} />
      )}
    </>
  );
}
function PrintFan() {
  const { t } = useLocale();
  return (
    <div className="printFan" aria-hidden>
      <div className="scribble printsLabel">
        {t("Your photos", "Deine Fotos")}
        <svg viewBox="0 0 76 32">
          <path d="M3 8Q28 37 71 11 M55 10Q66 12 72 10Q65 16 62 24" />
        </svg>
      </div>
      {[1, 2, 5].map((i) => (
        <div className="snap" key={i}>
          <img
            src={"/stills/strip-" + i + ".webp"}
            alt=""
            width={220}
            height={220}
            fetchPriority="high"
          />
        </div>
      ))}
      <div className="scribble movieLabel">
        {t("Your film", "Dein Film")}
        <svg viewBox="0 0 55 55">
          <path d="M7 4C32 6 47 20 36 51M29 39Q34 44 35 51Q40 45 47 43" />
        </svg>
      </div>
    </div>
  );
}
export function Opening() {
  const { t, locale, de } = useLocale();
  return (
    <section className="opening">
      <div className="pitch">
        <h1>
          {t("Turn family photos", "Mach aus euren Fotos")}{" "}
          <em>
            {t("into a film they’ll treasure.", "einen Film fürs Leben.")}
          </em>
        </h1>
        <p>
          {t(
            "Start with one photo and a memory.",
            "Starte mit einem Foto und einer Erinnerung.",
          )}{" "}
          <span>
            {t(
              "Watch your first 15 seconds free.",
              "Die ersten 15 Sekunden sind kostenlos.",
            )}
          </span>
        </p>
      </div>
      <PrintFan />
      <div className="motionWindow">
        <FilmArc />
      </div>
      <div className="pitchActions" id="first-action">
        <StartPreview />
      </div>
      <ul className="promises">
        <li>
          <LockKeyhole />
          {t("Private by default", "Von Anfang an privat")}
        </li>
        <li>
          <CreditCard />
          {t("No signup or card", "Ohne Konto oder Karte")}
        </li>
        <li>
          <Film />
          {t("15 seconds free", "15 Sekunden gratis")}
        </li>
        <li>
          <a href="#prices">
            <Ticket />
            {de ? "Filme ab " : "Films from "}
            {price("short", defaultMarket(locale), locale)}{" "}
            <ArrowRight size={13} />
          </a>
        </li>
      </ul>
    </section>
  );
}
