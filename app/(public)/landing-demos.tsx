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
  const [step, select] = useState<number | null>(null),
    [failed, fail] = useState(false);
  const v = useRef<HTMLVideoElement>(null);
  const s = storyData(films[1], de);
  function pick(i: number) {
    select(i);
    requestAnimationFrame(() =>
      document.getElementById("scene")?.scrollIntoView({ block: "center" }),
    );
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
  const steps = [
    {
      label: t("Photo", "Foto"),
      title: t("Start with one photo", "Wähle ein Foto"),
      detail: t(
        "Pick who it’s for, choose an occasion and find a photo that takes you back.",
        "Für wen ist der Film? Wähle den Anlass und ein Foto, das euch zurückversetzt.",
      ),
      demo: t("See Ellie’s photo", "Ellies Foto ansehen"),
    },
    {
      label: t("Memory", "Erinnerung"),
      title: t("Tell the story", "Erzähl die Geschichte"),
      detail: t(
        "Type a few words or record your voice. Watch the first 15 seconds free, then edit your film.",
        "Schreib ein paar Worte oder sprich sie ein. Sieh dir die ersten 15 Sekunden kostenlos an und bearbeite deinen Film.",
      ),
      demo: t("Read her memory", "Erinnerung lesen"),
    },
    {
      label: t("Gift", "Geschenk"),
      title: t("Give them the film", "Verschenke den Film"),
      detail: t(
        "Review every scene before you pay. Send a private link and download the film to keep.",
        "Prüfe jede Szene vor dem Kauf. Verschick einen privaten Link und lade deinen Film herunter.",
      ),
      demo: t("Play her opening · 0:15", "Filmanfang abspielen · 0:15"),
    },
  ];
  return (
    <section className="memorySteps" id="how">
      <div className="wrap">
        <div className="sectionTitle">
          <div className="eyebrow">{t("How it works")}</div>
          <h2>
            {t("From one photo", "Vom ersten Foto")}{" "}
            <em>{t("to a family film.", "zum Familienfilm.")}</em>
          </h2>
        </div>
        <div className="steps">
          {steps.map(({ label, title, detail, demo }, i) => (
            <article key={label}>
              <button
                type="button"
                className="stepArt"
                aria-pressed={step === i}
                aria-controls="scene"
                onClick={() => pick(i)}
              >
                {i === 0 ? (
                  <span className="stepPhone">
                    <img
                      width={190}
                      height={278}
                      alt=""
                      loading="lazy"
                      src={s.poster}
                    />
                  </span>
                ) : i === 1 ? (
                  <span className="stepNote" aria-hidden>
                    <img
                      width={210}
                      height={123}
                      alt=""
                      loading="lazy"
                      src="/films/first-pancake-2.webp"
                    />
                    <span>{s.lines[0]}</span>
                  </span>
                ) : (
                  <span className="stepPhone giftArt" aria-hidden>
                    <strong>{t("For Mom", "Für Mama")}</strong>
                    <img
                      width={190}
                      height={170}
                      alt=""
                      loading="lazy"
                      src="/films/first-pancake-3.webp"
                    />
                    <Play size={31} fill="currentColor" />
                    <span>{t("Love, Ellie", "Deine Ellie")}</span>
                  </span>
                )}
                <span className="stepTag">{label}</span>
                <span className="sr-only">{demo}</span>
              </button>
              <h3>
                {i + 1}. {title}
              </h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
        <div
          id="scene"
          hidden={step === null}
          className={"stepVisual step" + step}
        >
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
          />
          <div className="stepDetail" aria-live="polite">
            <small>
              {t(
                "The First Pancake · Fictional example",
                "Der erste Pfannkuchen · Fiktives Beispiel",
              )}
            </small>
            <h3>{steps[step ?? 0].title}</h3>
            <p>
              {
                [
                  t(
                    "Ellie chose a Sunday morning in 1996. Look closely at the plate her mom is handing her.",
                    "Ellie hat ein Foto von einem Sonntagmorgen 1996 gewählt. Schau dir den Teller an, den Mama ihr reicht.",
                  ),
                  t(
                    "Ellie remembered who always got the first pancake. She wrote down one sentence in her own words.",
                    "Ellie wusste noch genau, wer immer den ersten Pfannkuchen bekam. Sie fasste die Erinnerung in einem Satz zusammen.",
                  ),
                  t(
                    "Thirty years later, Ellie got up early to return the favour. Play the opening she made for her mom’s 60th birthday.",
                    "Dreißig Jahre später stand Ellie früh auf, um sich zu revanchieren. Schau dir den Filmanfang für Mamas 60. Geburtstag an.",
                  ),
                ][step ?? 0]
              }
            </p>
            {step !== null && step < 2 ? (
              <button
                type="button"
                className="inlineLink"
                onClick={() => pick(step + 1)}
              >
                {steps[step + 1].demo} <ArrowRight size={17} />
              </button>
            ) : (
              <a
                className="inlineLink"
                href={href(failed ? s.path : s.template + "#guide")}
                onClick={() => {
                  if (!failed) measure("landing_start");
                }}
              >
                {failed
                  ? t("Watch example", "Film ansehen")
                  : t(
                      "Use this story structure",
                      "So eine Geschichte erzählen",
                    )}{" "}
                <ArrowRight size={17} />
              </a>
            )}
          </div>
          <button
            className="icon closeStep"
            type="button"
            aria-label={t("Close", "Schließen")}
            onClick={() => {
              v.current?.pause();
              select(null);
              document
                .querySelectorAll<HTMLButtonElement>(".steps button")
                [step ?? 0].focus();
            }}
          >
            <X size={19} />
          </button>
        </div>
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
