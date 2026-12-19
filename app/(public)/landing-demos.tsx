"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Gift,
  Play,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { films, storyData } from "@/lib/films";
import { measure } from "@/lib/client";
import { useLocale } from "../locale";
import { StartPreview } from "./screening";
import { useFilm } from "./story-choice";

const AlbumPreview = dynamic(() => import("./album-preview"), { ssr: false });
export function Album() {
  const { de, t, href } = useLocale();
  const film = useFilm();
  const [story, select] = useState<boolean | null>(null);
  const dance = story ?? film === films[2];
  const root = useRef<HTMLElement>(null);
  const [ready, mount] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      mount(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          mount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px" },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  const counted = useRef(false);
  function count(e: React.MouseEvent) {
    if (
      !(e.target instanceof Element) ||
      !e.target.closest("a,button,input,video")
    )
      return;
    if (!counted.current) {
      measure("album_demo");
      counted.current = true;
    }
  }
  return (
    <section
      id="album"
      className="albumSample"
      ref={root}
      onClickCapture={count}
    >
      <div className="wrap">
        <div className="eyebrow">
          <BookOpen size={16} />
          {t("Interactive memory book", "Interaktives Erinnerungsbuch")}
        </div>
        <h2>
          {t("Some words belong", "Manche Worte gehören")}{" "}
          <em>{t("behind a photo.", "hinter ein Foto.")}</em>
        </h2>
        <p>
          {t(
            "Turn a photo over, play the film or slide between then and now. Try either book below.",
            "Dreh ein Foto um, spiel den Film ab oder vergleiche damals und heute. Probier beide Bücher aus.",
          )}
        </p>
        <div className="albumChoice">
          {[
            t("Mom’s 60th", "Mamas 60."),
            t("Grandparents’ 50th", "Goldene Hochzeit"),
          ].map((title, i) => (
            <button
              key={i}
              aria-pressed={dance === !!i}
              onClick={() => {
                mount(true);
                select(!!i);
              }}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div className="albumSlot">
        {ready ? (
          <AlbumPreview key={String(dance)} dance={dance} />
        ) : (
          <a
            className="plain"
            href={href(
              "/examples/memory-book" + (dance ? "?story=kitchen-dance" : ""),
            )}
          >
            {de ? "Erinnerungsbuch entdecken" : "Explore a memory book"} ↗
          </a>
        )}
      </div>
    </section>
  );
}

export function Transformation() {
  const { t, de, href } = useLocale();
  const [step, select] = useState(0),
    [failed, fail] = useState(false);
  const v = useRef<HTMLVideoElement>(null);
  const s = storyData(films[1], de);
  function pick(i: number) {
    select(i);
    const video = v.current!;
    if (i !== 2) {
      video.pause();
      video.currentTime = 0;
      return;
    }
    void video.play().catch((e) => {
      if (e.name !== "AbortError") fail(true);
    });
  }
  const labels = [
    t("The photo", "Das Foto"),
    t("The memory", "Die Erinnerung"),
    t("The film", "Der Film"),
  ];
  return (
    <section className="wrap memorySteps" id="how">
      <article>
        <div className="eyebrow">{t("How it works")}</div>
        <h2>
          {t("It starts with", "Am Anfang steht")}{" "}
          <em>{t("one little detail.", "ein kleines Detail.")}</em>
        </h2>
        <div className="steps">
          {labels.map((title, i) => (
            <button key={i} aria-pressed={step === i} onClick={() => pick(i)}>
              <span>0{i + 1}</span>
              {title}
              {i === 2 && <Play size={13} />}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <p>
            {
              [
                t(
                  "Ellie chose a Sunday morning in 1996. Look closely at the plate her mom is handing her.",
                  "Ellie hat ein Foto von einem Sonntagmorgen 1996 gewählt. Schau dir den Teller an, den Mama ihr reicht.",
                ),
                t(
                  "You can type a few words or record them. Ellie remembered who always got the first pancake.",
                  "Schreib ein paar Zeilen oder sprich sie ein. Ellie wusste noch genau, wer immer den ersten Pfannkuchen bekam.",
                ),
                t(
                  "Hear the music, read her words and see what happened thirty years later. You can change your own opening before you pay.",
                  "Hör die Musik, lies ihre Worte und sieh, was dreißig Jahre später passiert ist. Deinen eigenen Anfang kannst du vor dem Kauf ändern.",
                ),
              ][step]
            }
          </p>
        </div>
        {step < 2 ? (
          <button className="inlineLink" onClick={() => pick(step + 1)}>
            {step === 0
              ? t("Read Ellie’s memory", "Ellies Erinnerung lesen")
              : t(
                  "Play her opening · 0:15",
                  "Filmanfang abspielen · 0:15",
                )}{" "}
            <ArrowRight size={17} />
          </button>
        ) : (
          <a
            className="inlineLink"
            href={href(s.template)}
            onClick={() => measure("landing_start")}
          >
            {t("Use this story structure", "So eine Geschichte erzählen")}{" "}
            <ArrowRight size={17} />
          </a>
        )}
      </article>
      <div id="scene" className={"stepVisual step" + step}>
        <figure hidden={step === 2}>
          <img
            loading="lazy"
            width={850}
            height={567}
            src={s.poster}
            alt={s.posterAlt}
          />
          <figcaption>
            {step === 0
              ? t("Sunday mornings, 1996", "Sonntagmorgen, 1996")
              : s.lines[0]}
          </figcaption>
        </figure>
        <video
          ref={v}
          aria-label={s.title}
          preload="none"
          hidden={step !== 2}
          controls
          playsInline
          src={s.video}
          onPlay={() => {
            fail(false);
            measure("scene_play");
          }}
        >
          <track
            kind="captions"
            src={s.captions}
            srcLang={s.lang}
            label={de ? "Deutsch" : "English"}
          />
        </video>
        {step === 2 && failed && (
          <a className="inlineLink" href={href(s.path)}>
            {t("Watch example", "Film ansehen")} ↗
          </a>
        )}
      </div>
    </section>
  );
}

export function GiftSample({ qr }: { qr: string }) {
  const { de, t, href } = useLocale(),
    s = storyData(films[1], de);
  const [opened, open] = useState(false),
    [reply, set] = useState(""),
    [preview, show] = useState(false);
  function print() {
    document.body.classList.add("printDemo");
    window.addEventListener(
      "afterprint",
      () => document.body.classList.remove("printDemo"),
      { once: true },
    );
    window.print();
  }
  return (
    <section className="wrap giftSample" id="gift">
      <article>
        <div className="eyebrow">
          <Gift size={17} />
          {t("The gift reveal", "Der Geschenkmoment")}
        </div>
        <h2>
          {t("Be there when", "Sei dabei, wenn")}{" "}
          <em>{t("she presses play.", "sie auf Play drückt.")}</em>
        </h2>
        <p>
          {t(
            "Send a private link or slip a QR card into an envelope. Choose when the gift opens and add a PIN if you like. Your family only needs a browser.",
            "Verschick einen privaten Link oder steck eine QR-Karte in einen Umschlag. Du bestimmst, wann sich das Geschenk öffnen lässt, auf Wunsch mit PIN. Ein Browser genügt.",
          )}
        </p>
        <StartPreview label={t("Make a gift", "Geschenk gestalten")} />
        <div className="sampleCard">
          <img
            src={qr}
            width={115}
            height={115}
            loading="lazy"
            alt={t(
              "QR code to this public gift example",
              "QR-Code zum öffentlichen Beispielgeschenk",
            )}
          />
          <div>
            <strong>{t("For Mom, with love", "Für Mama, von Herzen")}</strong>
            <small>
              {t(
                "Scan to open a sample gift · Scenes of Us",
                "Scannen und Beispiel öffnen · Scenes of Us",
              )}
            </small>
            <button className="plain" onClick={print}>
              <Printer size={16} />
              {t("Print sample card", "Musterkarte drucken")}
            </button>
          </div>
        </div>
      </article>
      <div className="phoneShell">
        <div className="giftPhone">
          <small>
            {t("Fictional gift preview", "Fiktives Beispielgeschenk")}
          </small>
          {!opened ? (
            <>
              <img
                loading="lazy"
                src="/films/first-pancake-3.webp"
                width={432}
                height={328}
                alt={t(
                  "Ellie serves her mother breakfast",
                  "Ellie serviert ihrer Mutter das Frühstück",
                )}
              />
              <h3>
                {t(
                  "A little something for you,",
                  "Eine kleine Überraschung für dich,",
                )}{" "}
                <em>{de ? "Mama." : "Mom."}</em>
              </h3>
              <button
                className="btn"
                onClick={() => {
                  open(true);
                  measure("reveal_demo");
                }}
              >
                {t("Open your gift", "Geschenk öffnen")}
                <ArrowRight size={17} />
              </button>
            </>
          ) : (
            <>
              <video
                aria-label={s.title}
                controls
                playsInline
                poster={s.poster}
                preload="none"
                src={s.video}
              >
                <track
                  kind="captions"
                  src={s.captions}
                  srcLang={s.lang}
                  label={de ? "Deutsch" : "English"}
                />
              </video>
              <a
                className="plain"
                href={href("/examples/memory-book?story=first-pancake")}
              >
                <BookOpen size={16} />
                {t("Open the book", "Buch öffnen")}
              </a>
              {preview ? (
                <blockquote>{reply}</blockquote>
              ) : (
                <label>
                  {t("Try a reply", "Antwort ausprobieren")}
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={reply}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
              )}
              <small>
                {t(
                  "Only on this screen. Nothing is sent.",
                  "Nur auf diesem Bildschirm. Es wird nichts gesendet.",
                )}
              </small>
              <div className="row">
                <button
                  className="plain"
                  disabled={!reply.trim()}
                  onClick={() => show(!preview)}
                >
                  {preview
                    ? t("Edit", "Ändern")
                    : t("Preview reply", "Vorschau")}
                </button>
                <button
                  className="plain"
                  onClick={() => {
                    set("");
                    show(false);
                    open(false);
                  }}
                >
                  <RotateCcw size={14} />
                  {t("Reset", "Zurücksetzen")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function MobileAction() {
  const { t } = useLocale();
  const [show, set] = useState(false),
    [dismissed, hide] = useState(false);
  useEffect(() => {
    const controls = document.querySelectorAll<HTMLElement>(
      "#first-action,#prices,#album,#gift,.closing,footer,.shelfInfo",
    );
    const first = controls[0];
    const visible = new Set<Element>();
    if (!first || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      set(first.getBoundingClientRect().bottom < 0 && !visible.size);
    });
    controls.forEach((el) => observer.observe(el));
    function solo(e: Event) {
      document
        .querySelectorAll<HTMLMediaElement>("video,audio")
        .forEach((other) => {
          if (e.target !== other && !other.paused) other.pause();
        });
    }
    document.addEventListener("play", solo, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("play", solo, true);
    };
  }, []);
  return show && !dismissed ? (
    <aside className="mobilePreview">
      <StartPreview
        sticky
        label={t("Free preview", "Kostenlos ausprobieren")}
      />
      <button
        className="icon"
        aria-label={t("Dismiss shortcut", "Schnellzugriff schließen")}
        onClick={() => hide(true)}
      >
        <X size={18} />
      </button>
    </aside>
  ) : null;
}
