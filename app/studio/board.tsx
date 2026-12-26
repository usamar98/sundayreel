"use client";
import { useLocale } from "@/app/locale";
import { useState } from "react";
import {
  Lock,
  Unlock,
  ChevronRight,
  ChevronLeft,
  Check,
  RotateCw,
  Trash2,
} from "lucide-react";
import { api, media } from "@/lib/client";
import {
  clock,
  activeTerms,
  editionLocked,
  enabled,
  price,
  offers,
  availableMarkets,
  planName,
} from "@/lib/catalog";
import { Billing } from "../billing";
import { VoiceChoice } from "./voice-choice";
import { canRead, voiceOf } from "@/lib/voiceover";
import { Restoration } from "./restoration";
import {
  timeline,
  minimumHold,
  conflict,
  uid,
  type Scene,
  type Draft,
  type Source,
} from "@/lib/timeline";
import type { Studio } from "@/lib/model";
import { PhotoMotion } from "./motion";
import { SceneClip } from "./clip";
import { templatePrompts } from "@/lib/interview";
import { Photos, Voice, sendFile } from "./inputs";
import type { Run } from "./studio";
type Change = (change: Partial<Scene>) => void;
export function Crop({ s, change }: { s: Scene; change: Change }) {
  const { t } = useLocale();
  return (
    <details>
      <summary>{t("Crop & color")}</summary>
      <div className="stack">
        <div className="crop">
          <img
            alt={t("Edited crop")}
            src={media(s.photo)}
            style={{
              objectFit: s.zoom === 1 ? "contain" : "cover",
              objectPosition: s.x + "% " + s.y + "%",
              transformOrigin: s.x + "% " + s.y + "%",
              transform: "rotate(" + s.rotation + "deg) scale(" + s.zoom + ")",
              filter: s.color ? "saturate(1.2) brightness(1.07)" : "",
            }}
          />
        </div>
        <label>
          {t("Zoom")}
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={s.zoom}
            onChange={(e) => change({ zoom: +e.target.value })}
          />
        </label>
        <label>
          {t("Horizontal focus")}
          <input
            type="range"
            value={s.x}
            onChange={(e) => change({ x: +e.target.value })}
          />
        </label>
        <label>
          {t("Vertical focus")}
          <input
            type="range"
            value={s.y}
            onChange={(e) => change({ y: +e.target.value })}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={s.color}
            onChange={() => change({ color: !s.color })}
          />
          {t("Restore faded color")}
        </label>
        <div className="row">
          <button
            className="plain"
            onClick={() =>
              change({
                rotation: ((s.rotation + 90) % 360) as Scene["rotation"],
              })
            }
          >
            <RotateCw size={16} />
            {t("Rotate")}
          </button>
          <button
            className="plain"
            onClick={() =>
              change({ rotation: 0, zoom: 1, x: 50, y: 50, color: false })
            }
          >
            {t("Reset to original")}
          </button>
        </div>
        <details>
          <summary>{t("Compare original framing")}</summary>
          <img src={media(s.photo)} alt={t("Uncropped original framing")} />
        </details>
      </div>
    </details>
  );
}
const prompts = {
  wedding: [
    "Which childhood detail stayed with you?",
    "Who helped get ready?",
    "Which gesture took you by surprise?",
    "What was the last thing you said before the ceremony?",
  ],
  memorial: [
    "Which everyday sound brings them back?",
    "What did they teach you?",
    "Which tradition do you still keep?",
    "What would you like to thank them for?",
  ],
  friendship: [
    "How did you meet?",
    "Which photo do you still laugh about?",
    "Which small habit would you recognize anywhere?",
    "What have you never told them?",
  ],
  pet: [
    "What was your favorite walk?",
    "What was their way of asking for a treat?",
    "Which sound did they recognize?",
    "What do you still do out of habit?",
  ],
  birthday: [
    "What tiny habit would everyone recognize?",
    "Which phrase did they say exactly?",
    "What did they always do on birthdays?",
    "What do you understand now that you missed as a kid?",
  ],
  anniversary: [
    "Which little ritual has lasted the longest?",
    "What did the room look like when you met?",
    "What ordinary day would you replay?",
    "What do you still laugh about?",
  ],
  retirement: [
    "What did the first day look like?",
    "What did they teach you by example?",
    "Which workplace tradition will you miss?",
    "What will you remember from the last day?",
  ],
  family: [
    "What did home sound like?",
    "Which recipe did everyone ask for?",
    "What happened at the table that day?",
    "Whose words can you still hear?",
  ],
};
export type Tools = {
  d: Draft;
  p: Studio;
  run: Run;
  edit: (d: Draft, id?: string) => void;
  flush: () => Promise<void>;
  refresh: () => Promise<Studio>;
};
export function Board({
  d,
  p,
  edit,
  run,
  files,
  samples,
  busy,
  flush,
  refresh,
}: Tools & {
  files: (f: File[]) => void;
  samples?: () => void;
  busy: boolean;
}) {
  const { locale, t } = useLocale();
  const canNarrate = p.narrator && (!p.local || d.language !== "de");
  const [i, choose] = useState(0),
    [q, ask] = useState(0),
    [drag, move] = useState(-1),
    [permission, allow] = useState(false),
    [note, explain] = useState(""),
    [paper, keepPaper] = useState(""),
    [reading, read] = useState("");
  const scenes = d.scenes,
    index = Math.min(i, scenes.length - 1),
    s = scenes[index],
    src = d.sources.find((m) => m.id === s.source)!;
  const audio = p.assets.find((a) => a.id === s.voice);
  const questions = prompts[
    d.occasion === "sixty" ? "birthday" : d.occasion
  ].map((prompt) => t(prompt));
  const beats = templatePrompts(d.template, locale.startsWith("de"));
  if (beats) questions.unshift(beats[0]);
  const reference = d.sources.find((m) => m.text)?.text.slice(0, 56);
  if (reference)
    questions.push(
      t("You mentioned “") +
        reference +
        t("”. What do you remember hearing next?"),
    );
  const change = (patch: Partial<Scene>, more: Partial<Draft> = {}) =>
    edit(
      {
        ...d,
        datesReviewed:
          patch.line !== undefined || patch.date !== undefined
            ? false
            : d.datesReviewed,
        scenes: scenes.map((a) =>
          a.id === s.id
            ? {
                ...a,
                approved: false,
                ...(patch.line !== undefined &&
                patch.line !== s.line &&
                audio?.kind === "narrator"
                  ? { voice: undefined, audioLength: 0, trim: 0 }
                  : {}),
                ...(patch.photo &&
                patch.photo !== a.photo &&
                p.assets.find((item) => item.id === a.clip)?.animation
                  ? { clip: undefined }
                  : {}),
                ...patch,
              }
            : a,
        ),
        ...more,
      },
      s.locked && patch.locked === false ? s.id : undefined,
    );
  function swap(from: number, to: number) {
    if (from <= 0 || to <= 0 || to >= scenes.length || from === to) return;
    const list = [...scenes];
    list.splice(to, 0, ...list.splice(from, 1));
    choose(to);
    edit({
      ...d,
      scenes: list.map((s, i) => ({
        ...s,
        chapter:
          i === 0
            ? "Opening"
            : i === list.length - 1
              ? "Dedication"
              : "Memories",
      })),
    });
  }
  function source(text: string, paper?: string) {
    const m: Source = {
      id: uid(),
      text,
      photo: s.photo,
      voice: s.voice,
      paper,
    };
    change({ line: text, source: m.id }, { sources: [...d.sources, m] });
  }
  const years = conflict(d);
  const chooseIndex = (i: number) => {
    choose(i);
    explain("");
    allow(false);
    keepPaper("");
    read("");
  };
  const ai = async (operation: string, asset?: string) => {
    await flush();
    const res = await api<{
      text: string;
      message: string;
      id?: string;
      seconds?: number;
    }>("ai", { operation, asset, id: s.id, permission });
    explain(res.message);
    if (operation === "read") read(res.text);
    else if (operation === "narrate" && res.id) {
      await refresh();
      change({
        voice: res.id,
        trim: 0,
        muted: false,
        audioLength: Math.min(index ? 60 : 15, res.seconds || 0),
      });
    } else if (res.text) change({ line: res.text });
  };
  return (
    <>
      <div className="options">
        <label>
          {t("Film title")}
          <input
            value={d.name}
            maxLength={48}
            onChange={(e) => edit({ ...d, name: e.target.value })}
          />
        </label>
        {(enabled.length > 1 || !enabled.includes(d.tier)) &&
          !p.orders.some(editionLocked) && (
            <label>
              {t("Edition")}
              <select
                disabled={p.hasFunding}
                value={d.tier}
                onChange={(e) =>
                  edit({
                    ...d,
                    tier: e.target.value as Draft["tier"],
                    market: availableMarkets(
                      e.target.value as Draft["tier"],
                    ).includes(d.market ?? "US")
                      ? d.market
                      : "US",
                  })
                }
              >
                {!enabled.includes(d.tier) && (
                  <option value={d.tier} disabled>
                    {t(
                      "Choose an available edition.",
                      "Wähle ein verfügbares Paket.",
                    )}
                  </option>
                )}
                {enabled.map((k) => (
                  <option key={k} value={k}>
                    {planName(offers[k].name, locale)} ·{" "}
                    {offers[k].from === offers[k].to && (
                      <>{clock(offers[k].to)} · </>
                    )}
                    {p.adminTest
                      ? t("Admin test", "Admin-Test")
                      : price(
                          k,
                          availableMarkets(k).includes(d.market ?? "US")
                            ? d.market
                            : "US",
                          locale,
                        )}
                    {!p.adminTest &&
                    !availableMarkets(k).includes(d.market ?? "US")
                      ? " USD"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        {!p.orders.some(editionLocked) && (
          <Billing
            adminTest={p.adminTest}
            tier={d.tier}
            market={d.market}
            disabled={p.hasFunding}
            onChange={(market) => edit({ ...d, market })}
          />
        )}
        {p.hasFunding && (
          <small>
            {t(
              "The package and billing region are fixed while contributions are active.",
              "Solange es Beiträge gibt, bleiben Paket und Rechnungsland unverändert.",
            )}
          </small>
        )}
        <label>
          {t("Film language", "Filmsprache")}
          <select
            value={d.language || "en"}
            onChange={(e) =>
              edit({ ...d, language: e.target.value as Draft["language"] })
            }
          >
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
          <small>
            {t(
              "Sets the captions and speech language. Your words stay unchanged.",
              "Legt die Sprache für Untertitel und Stimmen fest. Deine Texte bleiben unverändert.",
            )}
          </small>
        </label>
        {((p.ai && p.narrator) || p.filmVoice || voiceOf(d)) && (
          <VoiceChoice
            draft={d}
            available={!!p.filmVoice || (p.ai && p.narrator)}
            showLanguage={false}
            change={(patch) => edit({ ...d, ...patch })}
          />
        )}
        <label>
          {t("Tone")}
          <select
            value={d.tone}
            onChange={(e) =>
              edit({ ...d, tone: e.target.value as Draft["tone"] })
            }
          >
            {[
              "Warm",
              "Funny",
              "Understated",
              "Emotional",
              "Nostalgic",
              "Romantic",
              "Heartfelt",
              "Celebratory",
            ].map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Captions")}
          <select
            value={d.captions}
            onChange={(e) =>
              edit({ ...d, captions: e.target.value as Draft["captions"] })
            }
          >
            <option value="burn">{t("On the picture")}</option>
            <option value="file">{t("Separate subtitle file")}</option>
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={d.music}
            onChange={() => edit({ ...d, music: !d.music })}
          />
          {t("Original music")}
        </label>
      </div>
      <div className="boardGrid">
        <aside>
          <Photos
            label={t("Add photos")}
            add={files}
            disabled={busy}
            multiple
          />
          {samples && (
            <button className="plain" disabled={busy} onClick={samples}>
              {t("Add more sample photos")}
            </button>
          )}
          <div className="scenes">
            {timeline(d).map((a, j) => (
              <button
                key={a.id}
                draggable={!!j}
                onDragStart={() => move(j)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  swap(drag, j);
                  move(-1);
                }}
                onClick={() => chooseIndex(j)}
                aria-current={index === j}
                className="thumb"
              >
                <img src={media(a.photo)} alt="" />
                <span>
                  {j + 1}. {a.milestone || t(a.chapter)}
                  {(a.date || a.place) && (
                    <small>
                      {[a.date, a.place].filter(Boolean).join(" · ")}
                    </small>
                  )}
                  <small>
                    {clock(a.start)} – {clock(a.end)}
                  </small>
                </span>
                {a.approved ? (
                  <Check size={18} />
                ) : a.locked ? (
                  <Lock size={17} />
                ) : null}
              </button>
            ))}
          </div>
          <button
            className="plain"
            disabled={scenes.length < 3 || !scenes.slice(1).some((s) => s.date)}
            onClick={() =>
              edit({
                ...d,
                scenes: [
                  scenes[0],
                  ...scenes
                    .slice(1)
                    .sort((a, b) =>
                      (
                        a.date.match(/\d{4}(-\d\d-\d\d)?/)?.[0] ?? "9999"
                      ).localeCompare(
                        b.date.match(/\d{4}(-\d\d-\d\d)?/)?.[0] ?? "9999",
                      ),
                    ),
                ].map((s, i) => ({
                  ...s,
                  chapter:
                    i === 0
                      ? "Opening"
                      : i === scenes.length - 1
                        ? "Dedication"
                        : "Memories",
                })),
              })
            }
          >
            {t("Sort by confirmed dates")}
          </button>
        </aside>
        <article className="sheet" key={s.id}>
          <div className="row justify-between">
            <strong>
              {index + 1} / {scenes.length} · {t(s.chapter)}
            </strong>
            <div className="row">
              <button
                className="icon"
                aria-label={t("Move earlier")}
                disabled={index < 2}
                onClick={() => swap(index, index - 1)}
              >
                <ChevronLeft />
              </button>
              <button
                className="icon"
                aria-label={t("Move later")}
                disabled={!index || index === scenes.length - 1}
                onClick={() => swap(index, index + 1)}
              >
                <ChevronRight />
              </button>
              <button
                className="plain"
                onClick={() =>
                  change({ locked: !s.locked, approved: s.approved })
                }
              >
                {s.locked ? <Unlock size={16} /> : <Lock size={16} />}
                {s.locked ? t("Unlock") : t("Lock")}
              </button>
            </div>
          </div>
          <div className="boardContent">
            <div>
              <div className="crop">
                {[s.photo, s.pair].filter(Boolean).map((id) => (
                  <img
                    key={id}
                    src={media(id!)}
                    alt={t("Scene")}
                    style={{
                      width: s.pair ? "50%" : "100%",
                      transformOrigin: s.x + "% " + s.y + "%",
                      transform:
                        "rotate(" + s.rotation + "deg) scale(" + s.zoom + ")",
                      objectFit: s.zoom === 1 ? "contain" : "cover",
                      filter: s.color ? "saturate(1.2)" : "",
                    }}
                  />
                ))}
              </div>
              <fieldset disabled={s.locked || busy}>
                <Crop s={s} change={change} />
                <PhotoMotion
                  key={s.id + s.photo}
                  {...{ s, p, change, run, refresh, flush }}
                />
                <SceneClip key={s.id} {...{ s, change, run, refresh }} />
                <Restoration
                  scene={s}
                  {...{ p, d, flush, refresh, run, change }}
                />
                <details>
                  <summary>{t("Timing, date & comparison")}</summary>
                  <label>
                    {t("Milestone title", "Titel des Meilensteins")}
                    <input
                      value={s.milestone || ""}
                      maxLength={80}
                      onChange={(e) => change({ milestone: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Location")}
                    <input
                      value={s.place || ""}
                      maxLength={100}
                      onChange={(e) => change({ place: e.target.value })}
                    />
                  </label>
                  <div className="stack">
                    <label>
                      {t("Seconds on screen ·")} {s.hold}
                      <input
                        type="range"
                        disabled={!index}
                        min={Math.min(s.hold, minimumHold(activeTerms({ draft: d, orders: p.orders })))}
                        max="60"
                        value={s.hold}
                        onChange={(e) => change({ hold: +e.target.value })}
                      />
                    </label>
                    <label>
                      {t("Confirmed date (optional)")}
                      <input
                        type="date"
                        value={/^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : ""}
                        onChange={(e) => change({ date: e.target.value })}
                      />
                    </label>
                    <label>
                      {t(
                        "Year or approximate date",
                        "Jahr oder ungefähres Datum",
                      )}
                      <input
                        maxLength={20}
                        placeholder={t("Around 1996", "Um 1996")}
                        value={s.date}
                        onChange={(e) => change({ date: e.target.value })}
                      />
                    </label>
                    <label>
                      {t("Then and now")}
                      <select
                        value={s.pair || ""}
                        onChange={(e) =>
                          change({ pair: e.target.value || undefined })
                        }
                      >
                        <option value="">{t("One photo")}</option>
                        {scenes.map(
                          (a, j) =>
                            a.photo !== s.photo && (
                              <option value={a.photo} key={a.id}>
                                {t("Show alongside photo")} {j + 1}
                              </option>
                            ),
                        )}
                      </select>
                    </label>
                  </div>
                </details>
              </fieldset>
            </div>
            <div className="stack">
              <fieldset className="stack" disabled={s.locked || busy}>
                <label>
                  {index === 0
                    ? t("Opening line")
                    : index === scenes.length - 1
                      ? (beats?.[1] ??
                        t("What would you like to tell them now?"))
                      : questions[q % questions.length]}
                  <textarea
                    maxLength={160}
                    aria-label={t("Scene words")}
                    value={s.line}
                    placeholder={t("Write a line or let the photo speak.")}
                    onChange={(e) => change({ line: e.target.value })}
                    onBlur={() => {
                      if (!src.text && s.line) source(s.line);
                    }}
                  />
                </label>
                {index !== 0 && index !== scenes.length - 1 && (
                  <div className="row">
                    <button
                      className="plain"
                      onClick={() => ask((q + 1) % questions.length)}
                    >
                      {t("Ask something else")}
                    </button>
                    <button
                      className="plain"
                      onClick={() => chooseIndex(index + 1)}
                    >
                      {t("Skip")}
                    </button>
                  </div>
                )}
                <details>
                  <summary>{t("Voice & transcript")}</summary>
                  <Voice
                    label={s.voice ? t("Rerecord") : t("Record")}
                    onFile={(f) =>
                      run(async () => {
                        const a = await sendFile(f);
                        if (a.kind !== "audio")
                          throw Error(t("Upload a voice recording."));
                        await refresh();
                        change({
                          voice: a.id,
                          trim: 0,
                          audioLength: Math.min(index ? 60 : 15, a.seconds),
                          muted: false,
                        });
                      })
                    }
                  />
                  {voiceOf(d) && canRead({ ...s, muted: false }, p.assets) && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={!s.muted}
                        onChange={() => change({ muted: !s.muted })}
                      />
                      {t(
                        "Read this scene with the AI narrator",
                        "Diese Szene mit der KI-Stimme vorlesen",
                      )}
                    </label>
                  )}
                  {audio && (
                    <div className="stack">
                      <small>
                        {audio.kind === "narrator"
                          ? t("AI-generated narrator")
                          : t("Family recording")}{" "}
                        · {audio.seconds.toFixed(1)} s
                      </small>
                      <audio controls src={media(audio.id)} />
                      <label>
                        {t("Trim start (seconds)")}
                        <input
                          type="number"
                          step=".1"
                          min="0"
                          max={audio.seconds - 0.1}
                          value={s.trim}
                          onChange={(e) => {
                            const trim = Math.max(
                              0,
                              Math.min(audio.seconds - 0.1, +e.target.value),
                            );
                            change({
                              trim,
                              audioLength: Math.min(
                                index ? 60 : 15,
                                audio.seconds - trim,
                              ),
                            });
                          }}
                        />
                      </label>
                      <label>
                        {t("Play for (seconds)")}
                        <input
                          type="number"
                          min=".1"
                          step=".1"
                          max={Math.min(
                            audio.seconds - s.trim,
                            index ? 60 : 15,
                          )}
                          value={s.audioLength}
                          onChange={(e) =>
                            change({
                              audioLength: Math.max(
                                0.1,
                                Math.min(
                                  index ? 60 : 15,
                                  audio.seconds - s.trim,
                                  +e.target.value,
                                ),
                              ),
                            })
                          }
                        />
                      </label>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={s.muted}
                          onChange={() => change({ muted: !s.muted })}
                        />
                        {t("Mute for captions only")}
                      </label>
                      <button
                        className="plain"
                        disabled={
                          !permission || !p.ai || audio.kind === "narrator"
                        }
                        onClick={() => run(() => ai("transcribe", audio.id))}
                      >
                        {t("Transcribe, then correct above")}
                      </button>
                    </div>
                  )}
                  <button
                    className="plain"
                    onClick={() => {
                      if (!window.speechSynthesis) {
                        explain(
                          "Speech preview is unavailable on this device.",
                        );
                        return;
                      }
                      const v = new SpeechSynthesisUtterance(s.line || d.name);
                      const local = speechSynthesis
                        .getVoices()
                        .find(
                          (v) =>
                            v.localService &&
                            v.lang.startsWith(d.language ?? "en"),
                        );
                      if (!local) {
                        explain(
                          d.language === "de"
                            ? t(
                                "No offline German voice is installed.",
                                "Auf diesem Gerät ist keine deutsche Stimme installiert.",
                              )
                            : t(
                                "No offline English voice is installed.",
                                "Auf diesem Gerät ist keine englische Stimme installiert.",
                              ),
                        );
                        return;
                      }
                      v.lang = local.lang;
                      v.voice = local;
                      speechSynthesis.speak(v);
                    }}
                  >
                    {t("Preview pronunciation on device")}
                  </button>
                  {canNarrate && (p.local || (!voiceOf(d) && !audio)) && (
                    <button
                      className="plain"
                      disabled={!permission || !s.line}
                      onClick={() => run(() => ai("narrate"))}
                    >
                      {p.local
                        ? t("Make AI narration on this computer")
                        : t("Make AI narration")}
                    </button>
                  )}
                </details>
                <details>
                  <summary>{t("Letter or recipe")}</summary>
                  <Photos
                    add={(files) =>
                      run(async () => {
                        const a = await sendFile(files[0]);
                        keepPaper(a.id);
                        await refresh();
                      })
                    }
                    label={t("Add a page")}
                  />
                  {paper && (
                    <>
                      <img alt={t("Original page")} src={media(paper)} />
                      <button
                        className="plain"
                        disabled={!permission || !p.ai}
                        onClick={() => run(() => ai("read", paper))}
                      >
                        {t("Extract text")}
                      </button>
                      <label>
                        {t("Review or type the reading")}
                        <textarea
                          maxLength={160}
                          value={reading}
                          onChange={(e) => read(e.target.value)}
                        />
                      </label>
                      <button
                        className="plain"
                        disabled={!reading}
                        onClick={() => {
                          source(reading, paper);
                          keepPaper("");
                        }}
                      >
                        {t("Approve reading")}
                      </button>
                    </>
                  )}
                </details>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={permission}
                    onChange={(e) => allow(e.target.checked)}
                  />
                  {p.filmVoice && !p.ai
                    ? t(
                        "Allow fal.ai and ElevenLabs to read this line when I request narration. My own recording takes priority.",
                        "Wenn ich eine KI-Stimme anfordere, dürfen fal.ai und ElevenLabs diese Zeile vorlesen. Meine eigene Aufnahme hat Vorrang.",
                      )
                    : p.ai
                    ? t(
                        "Allow fal.ai and its model providers to process the selected memory, photo or recording only when I request a suggestion, transcript or narration.",
                      )
                    : canNarrate
                      ? t(
                          "Allow local suggestions and AI narration of this line when requested. Audio and page transcripts still need manual entry.",
                        )
                      : t(
                          "Use local story suggestions. Voice and page text need manual entry.",
                        )}
                </label>
                <button
                  className="plain"
                  disabled={!permission || !src.text}
                  onClick={() => run(() => ai("draft"))}
                >
                  {t("Regenerate just this line")}
                </button>
                {note && <small>{t(note)}</small>}
              </fieldset>
              <details>
                <summary>{t("Why this line?")}</summary>
                {src.paper && (
                  <img
                    src={media(src.paper)}
                    alt={t("Approved letter or recipe")}
                  />
                )}
                <p>{src.text || "This photo has no written memory yet."}</p>
                {!!s.line && s.line !== src.text && !s.locked && (
                  <button
                    className="plain"
                    onClick={() => source(s.line, src.paper)}
                  >
                    {t("Keep this correction as a new source")}
                  </button>
                )}
                <small>
                  {t("Photo")} {index + 1}{" "}
                  {audio
                    ? t(" · Recording ") +
                      s.trim.toFixed(1) +
                      "–" +
                      (s.trim + s.audioLength).toFixed(1) +
                      " s"
                    : ""}
                </small>
              </details>
              <div className="row">
                <button
                  className="btn dark small"
                  disabled={busy}
                  onClick={() => {
                    change({ approved: true });
                    if (index < scenes.length - 1) chooseIndex(index + 1);
                  }}
                >
                  {s.approved ? t("Approved") : t("Approve scene")}{" "}
                  <Check size={16} />
                </button>
                {index > 0 && (
                  <button
                    disabled={s.locked}
                    className="plain danger"
                    onClick={() => {
                      const remaining = scenes.filter((a) => a.id !== s.id);
                      edit({
                        ...d,
                        scenes: remaining.map((a, i) =>
                          i && i === remaining.length - 1
                            ? { ...a, chapter: "Dedication" }
                            : a,
                        ),
                      });
                      chooseIndex(0);
                    }}
                  >
                    <Trash2 size={16} />
                    {t("Remove")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
      {years.length > 0 && (
        <div className="sheet">
          <h3>{t("Check these years")}</h3>
          {years.map((y, i) => (
            <p key={i}>{y}</p>
          ))}
          <p>
            {t(
              "Remove an uncertain date in its scene or leave both perspectives.",
            )}
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={d.datesReviewed}
              onChange={() => edit({ ...d, datesReviewed: !d.datesReviewed })}
            />
            {t("I’ve checked the different years")}
          </label>
        </div>
      )}
    </>
  );
}
