"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Play, X } from "lucide-react";
import { useLocale } from "./locale";
import { films, shot, storyData, type Story } from "@/lib/films";
import { measure } from "@/lib/client";
import "./story-preview.css";

// Use the moment the story leads to when the original poster is a detail shot.
const scenes: Record<string, number> = {
  "the-old-bicycle": 1,
  "the-last-monday": 2,
  "kitchen-dance": 2,
  "the-little-white-shoes": 2,
  "the-bad-hair-years": 2,
  "the-things-you-left-us": 2,
  "that-empty-passenger-seat": 0,
  "before-we-existed": 2,
  "our-first-apartment": 1,
  "her-secret-recipe": 1,
};
export function scenePhoto(f: Story) {
  const index = scenes[f.slug];
  return index === undefined ? storyData(f, false).poster : shot(f.slug, index);
}
export function StoryCard({
  film,
  onPlay,
  onPick,
}: {
  film: Story;
  onPlay: () => void;
  onPick?: () => void;
}) {
  const { de, t, href } = useLocale();
  const s = storyData(film, de);
  const action = (
    <>
      {t("Use this story", "Vorlage wählen")}
      <span className="sr-only"> · {s.title}</span>{" "}
      <ArrowRight size={16} aria-hidden />
    </>
  );
  return (
    <article className="storyCard">
      <button
        type="button"
        className="storyPoster"
        onClick={onPlay}
        aria-haspopup="dialog"
      >
        <span className="sr-only">{t("Play ", "Abspielen · ") + s.title}</span>
        <img
          src={scenePhoto(film)}
          alt=""
          width={500}
          height={400}
          loading="lazy"
        />
        <span className="storyGenre">{s.category}</span>
        <span className="storyPlay">
          <Play size={20} fill="currentColor" aria-hidden />
        </span>
        <span className="storyRuntime">0:15</span>
      </button>
      <div className="storyCaption">
        <h3>{s.title}</h3>
        <p>{s.description}</p>
        {onPick ? (
          <button type="button" className="usePlot" onClick={onPick}>
            {action}
          </button>
        ) : (
          <a
            className="usePlot"
            href={href(s.template + "#guide")}
            onClick={() => measure("landing_start")}
          >
            {action}
          </a>
        )}
      </div>
    </article>
  );
}

// Mount only in response to a play gesture. Keep the movie and the decision
// to use its structure separate from the customer's own photos and script.
export function StoryPreview({
  film,
  onDismiss,
  onPick,
}: {
  film: Story;
  onDismiss: () => void;
  onPick?: () => void;
}) {
  const { de, t, href } = useLocale();
  const s = storyData(film, de);
  const ref = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const counted = useRef(false);
  const action = (
    <>
      {t("Use this story", "Vorlage wählen")}
      <ArrowRight size={17} />
    </>
  );
  function dismiss() {
    // Close while the dialog is connected so the browser restores focus.
    ref.current?.close();
    onDismiss();
  }
  useEffect(() => {
    const dialog = ref.current!,
      player = video.current!;
    dialog.showModal();
    void player.play().catch(() => {
      /* Native controls remain available for gesture-only playback. */
    });
    return () => {
      player.pause();
      dialog.close();
    };
  }, []);
  return (
    <dialog
      className="storyPreview"
      ref={ref}
      aria-label={s.title}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div>
        <div className="previewHeading">
          <div>
            <small>{t("Fictional example", "Fiktives Beispiel")} · 0:15</small>
            <strong>{s.title}</strong>
          </div>
          <button
            type="button"
            className="icon"
            aria-label={t("Close", "Schließen")}
            onClick={dismiss}
          >
            <X size={21} />
          </button>
        </div>
        <video
          ref={video}
          controls
          playsInline
          aria-label={s.title}
          src={s.video}
          poster={s.poster}
          onPlay={() => {
            if (!onPick && !counted.current) {
              counted.current = true;
              measure("sample_play");
            }
          }}
          onEnded={() => {
            if (!onPick) {
              counted.current = false;
              measure("sample_complete");
            }
          }}
          onError={() => setFailed(true)}
        >
          {film === films[0] && !de && (
            <track
              kind="captions"
              label="English"
              src={s.captions}
              srcLang="en"
            />
          )}
        </video>
        {failed && (
          <a className="plain" href={s.video}>
            {t("Open the sample MP4", "Beispiel als MP4 öffnen")} ↗
          </a>
        )}
        <div className="previewDecision">
          {onPick ? (
            <button type="button" className="btn" onClick={onPick}>
              {action}
            </button>
          ) : (
            <a
              className="btn"
              href={href(s.template + "#guide")}
              onClick={() => measure("landing_start")}
            >
              {action}
            </a>
          )}
          {!onPick && (
            <a href={href(s.path)}>
              {t("Film & transcript", "Film und Text")} ↗
            </a>
          )}
        </div>
      </div>
    </dialog>
  );
}
