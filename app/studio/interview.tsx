"use client";
import { useState } from "react";
import { useLocale } from "../locale";
import { api, media } from "@/lib/client";
import { films } from "@/lib/films";
import { interviewQuestions, toneNames, followUp } from "@/lib/interview";
import { append, type Draft } from "@/lib/timeline";
import { Voice, sendFile } from "./inputs";
import { useFileURL } from "./video-input";
import type { Tools } from "./board";

export function Interview({
  d,
  p,
  edit,
  run,
  flush,
  refresh,
  busy: working,
}: Tools & { busy: boolean }) {
  const { de, t } = useLocale();
  const [isOpen, show] = useState(false);
  const [index, pick] = useState(0),
    [question, ask] = useState(-1),
    [line, write] = useState(""),
    [voice, record] = useState<File>(),
    [allow, consent] = useState(false),
    [busy, set] = useState(false);
  const url = useFileURL(voice);
  const [undo, remember] = useState<{ before: Draft; after: Draft }>();
  const scene = d.scenes[index] ?? d.scenes[0];
  const questions = interviewQuestions(de),
    template = films.find((f) => f.slug === d.template);
  const prompt =
    question === -1
      ? (template?.question[de ? 1 : 0] ?? questions[0])
      : questions[question];
  const [again, reply] = useState("");
  const ready = d.scenes.find(
    (s) => s.id !== scene.id && !s.line && !s.locked && !s.approved && !s.voice,
  );
  const add = !!scene.line || scene.locked || scene.approved || !!scene.voice;
  const reset = () => {
    write("");
    record(undefined);
  };
  async function accept() {
    await flush();
    const audio = voice ? await sendFile(voice) : undefined;
    if (audio && audio.kind !== "audio") throw Error(t("Use an audio file."));
    if (audio) await refresh();
    const answer = line.trim();
    const draft = append(d, scene.photo, answer, audio);
    const newScene = draft.scenes.pop()!;
    if (add)
      draft.scenes.splice(
        Math.min(index + 1, Math.max(1, d.scenes.length - 1)),
        0,
        newScene,
      );
    else
      draft.scenes[index] = {
        ...scene,
        line: answer,
        source: newScene.source,
        voice: audio?.id,
        audioLength:
          index === 0
            ? Math.min(15, newScene.audioLength)
            : newScene.audioLength,
        approved: false,
      };
    draft.scenes = draft.scenes.map((s, i) =>
      s.locked
        ? s
        : {
            ...s,
            chapter:
              i === 0
                ? "Opening"
                : i === draft.scenes.length - 1
                  ? "Dedication"
                  : "Memories",
          },
    );
    edit(draft);
    remember({ before: d, after: draft });
    reset();
    reply(answer);
    await flush();
    const n = ready
      ? draft.scenes.findIndex((s) => s.id === ready.id)
      : draft.scenes.length - 1;
    pick(n);
    const fallback = followUp(
      answer,
      d.tone,
      draft.scenes.length > 2 && n === draft.scenes.length - 1,
    );
    ask(fallback);
    if (p.ai && allow && answer) {
      const result = await api<{ question: number }>("ai", {
        operation: "question",
        permission: true,
        id: newScene.source,
        locale: de ? "de" : "en",
      }).catch(() => null);
      if (result) ask(result.question);
    }
  }
  return (
    <details className="guests" onToggle={(e) => show(e.currentTarget.open)}>
      <summary>
        {t("Guide me through my memories", "Hilf mir beim Erinnern")}
      </summary>
      {isOpen && (
        <div className="stack">
          <p>
            {t(
              "Start with a photo. Your answer becomes an editable scene. A new answer about the same photo gets its own scene.",
              "Wähle ein Foto. Deine Antwort wird zu einer bearbeitbaren Szene. Jede weitere Erinnerung zum selben Foto bekommt eine eigene Szene.",
            )}
          </p>
          <label>
            {t("Interview tone", "Erzählton")}
            <select
              value={d.tone}
              onChange={(e) =>
                edit({ ...d, tone: e.target.value as Draft["tone"] })
              }
            >
              {toneNames.map((n) => (
                <option key={n} value={n}>
                  {t(n)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Photo for this answer", "Foto zu dieser Antwort")}
            <select
              value={scene.id}
              onChange={(e) =>
                pick(d.scenes.findIndex((s) => s.id === e.target.value))
              }
            >
              {d.scenes.map((s, i) => (
                <option key={s.id} value={s.id}>
                  {i + 1} · {s.line || t(s.chapter)}
                </option>
              ))}
            </select>
          </label>
          <img
            src={media(scene.photo)}
            width="175"
            alt={t("Selected photograph", "Ausgewähltes Foto")}
          />
          {again && (
            <small>
              {t("Your last answer", "Deine letzte Antwort")} · {again}
            </small>
          )}
          <label>
            {prompt}
            <textarea
              value={line}
              onChange={(e) => write(e.target.value)}
              maxLength={160}
            />
          </label>
          <Voice
            onFile={record}
            onRecording={set}
            label={t("Record an answer", "Antwort aufnehmen")}
          />
          {url && <audio controls src={url} />}
          {p.ai && (
            <label className="check">
              <input
                type="checkbox"
                checked={allow}
                onChange={() => consent(!allow)}
              />
              {t(
                "Let fal.ai (OpenRouter) choose the next question using this written answer and tone.",
                "fal.ai (OpenRouter) darf anhand dieser schriftlichen Antwort und des Erzähltons die nächste Frage auswählen.",
              )}
            </label>
          )}
          <div className="row">
            <button
              className="btn small"
              disabled={
                working ||
                busy ||
                (!line.trim() && !voice) ||
                (add && d.scenes.length >= 50)
              }
              onClick={() => run(accept)}
            >
              {t("Use this answer", "Antwort übernehmen")}
            </button>
            <button
              className="plain"
              disabled={busy}
              onClick={() =>
                ask((Math.max(0, question) + 1) % questions.length)
              }
            >
              {t("Ask something else")}
            </button>
            <button
              className="plain"
              disabled={busy}
              onClick={() => {
                reset();
                pick((index + 1) % d.scenes.length);
                ask((Math.max(0, question) + 1) % questions.length);
              }}
            >
              {t("Skip")}
            </button>
            {undo && JSON.stringify(d) === JSON.stringify(undo.after) && (
              <button
                className="plain"
                onClick={() => {
                  edit(undo.before);
                  remember(undefined);
                  reply("");
                  pick(0);
                }}
              >
                {t("Undo answer", "Antwort rückgängig machen")}
              </button>
            )}
          </div>
        </div>
      )}
    </details>
  );
}
