"use client";
import { useState, useEffect, useRef } from "react";
import { brand } from "@/lib/brand";
import { Reader } from "./book";
import type { ReaderData } from "@/lib/book";
import { api, browserValue, media } from "@/lib/client";
import {
  Movie,
  Voice,
  Photos,
  sendFile,
  rightsCopy,
  UploadMeter,
} from "./studio/inputs";
import { VideoInput, useFileURL } from "./studio/video-input";
import { GuestFunding, type RoomFunding } from "./funding";
import { LanguageSwitch, useLocale } from "./locale";
import { Logo, Sun } from "./ui";
import "./studio/studio.css";

type View = {
  message: string;
  output?: string;
  download?: boolean;
  vtt?: string;
  burn?: boolean;
  book?: ReaderData;
  language?: "en" | "de";
  recipient?: string;
  cover?: string;
  closing?: string;
  share?: boolean;
  replies?: boolean;
  bonus?: { text: string; photo?: string; voice?: string; clip?: string }[];
  due?: number;
  chapters?: { title: string; mine: boolean; reserved: boolean }[];
  funding?: RoomFunding;
};
const giftAsset = (id: string) => media(id, false, true) + "&book=1";

export default function PrivateLink({ scope }: { scope: "invite" | "gift" }) {
  const { t, locale } = useLocale();
  const [view, show] = useState<View>(),
    [needsPin, ask] = useState(false),
    [pin, write] = useState(""),
    [err, error] = useState(""),
    [busy, set] = useState(false);
  const [open, reveal] = useState(false),
    [reading, read] = useState(false),
    [played, watch] = useState(false),
    [ended, finish] = useState(false),
    [text, say] = useState(""),
    [rights, permit] = useState(false),
    [include, agree] = useState(false),
    [chapter, choose] = useState("");
  const [photo, select] = useState<File>(),
    [voice, record] = useState<File>(),
    [clip, film] = useState<File>(),
    [sent, done] = useState(""),
    [url, share] = useState(""),
    [copied, copy] = useState(false),
    [videoActive, video] = useState(false),
    [audioActive, sound] = useState(false),
    [version, reset] = useState(0);
  const initial = useRef(false),
    submission = useRef(""),
    files = useRef(new WeakMap<File, string>());
  const gift = scope === "gift",
    capturing = videoActive || audioActive;
  const voiceURL = useFileURL(voice),
    photoURL = useFileURL(photo);
  async function enter(pin: string) {
    set(true);
    error("");
    try {
      const link = location.hash ? location.href : "";
      if (location.hash) {
        const g = await api<{ scope: string; pin?: boolean }>("open", {
          scope,
          key: location.hash.slice(1),
          pin,
        });
        if (g.pin) {
          ask(true);
          return;
        }
        if (g.scope !== scope)
          throw Error(
            t("Use the original link.", "Verwende den ursprünglichen Link."),
          );
        history.replaceState(history.state, "", location.pathname);
      }
      ask(false);
      write("");
      const data = await api<View>("view", { scope });
      show(data);
      if (data.share && link) share(link);
      if (gift) done(browserValue("sr-erase-" + data.output) || "");
      else choose(data.chapters?.find((c) => c.mine)?.title || "");
    } catch (e) {
      error((e as Error).message);
    } finally {
      set(false);
    }
  }
  useEffect(() => {
    if (initial.current) return;
    initial.current = true;
    void enter("");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function resetMessage() {
    reset((v) => v + 1);
    record(undefined);
    film(undefined);
    select(undefined);
    say("");
    agree(false);
    video(false);
    sound(false);
    permit(false);
    submission.current = "";
    files.current = new WeakMap();
  }
  async function upload(file?: File, video = false) {
    if (!file) return;
    const old = files.current.get(file);
    if (old) return old;
    const a = await sendFile(file, scope, video);
    files.current.set(file, a.id);
    return a.id;
  }
  async function submit() {
    set(true);
    error("");
    try {
      submission.current ||= crypto.randomUUID();
      const res = await api<{ erase: string }>("contribute", {
        scope,
        rights,
        text,
        chapter,
        epilogue: include,
        photo: await upload(photo),
        voice: await upload(voice),
        clip: await upload(clip, true),
        submission: submission.current,
      });
      done(res.erase);
      resetMessage();
      if (gift) browserValue("sr-erase-" + view?.output, res.erase);
    } catch (e) {
      error((e as Error).message);
    } finally {
      set(false);
    }
  }
  async function claim(chapter: string) {
    set(true);
    error("");
    try {
      show(await api<View>("claim", { scope, chapter }));
      choose(chapter);
    } catch (e) {
      error((e as Error).message);
    } finally {
      set(false);
    }
  }
  const mine = view?.chapters?.find((c) => c.mine)?.title;
  const hasMessage = !!(text.trim() || voice || photo || clip);
  const flow = async (work: () => Promise<void>) => {
    try {
      set(true);
      error("");
      await work();
    } catch (e) {
      error((e as Error).message);
    } finally {
      set(false);
    }
  };
  const problem = err ? (
    <div className="alert" role="alert">
      {t(err)}
      {!view && !needsPin && (
        <button className="plain" disabled={busy} onClick={() => enter("")}>
          {t("Retry", "Erneut versuchen")}
        </button>
      )}
    </div>
  ) : null;
  return (
    <main className={"wrap work privateReveal " + (reading ? "" : "narrow")}>
      <UploadMeter />
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Logo />
        <LanguageSwitch />
      </div>
      <div className="mt-12 stack">
        {needsPin && (
          <form
            className="sheet stack"
            onSubmit={(e) => {
              e.preventDefault();
              void enter(pin);
            }}
          >
            <label>
              {t("Gift PIN", "Geschenk-PIN")}
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={8}
                value={pin}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <button className="btn" disabled={busy || !pin}>
              {t("Unlock", "Entsperren")}
            </button>
          </form>
        )}
        {!needsPin && !view && !err && (
          <p role="status">
            {t("Checking this private link…", "Privater Link wird geprüft …")}
          </p>
        )}
        {!view && problem}
        {view &&
          (gift && !open ? (
            <section className="giftCard">
              <Sun />
              {view.cover && (
                <img
                  className="chosen"
                  style={{
                    maxWidth: 470,
                    maxHeight: 340,
                    objectFit: "contain",
                  }}
                  alt={t("Gift cover", "Titelbild des Geschenks")}
                  src={giftAsset(view.cover)}
                />
              )}
              <h1>{view.message}</h1>
              <button
                className="btn mx-auto"
                onClick={() => {
                  reveal(true);
                  void api("reveal", { scope }).catch(() => {});
                }}
              >
                {t("Open your film", "Film öffnen")}
              </button>
            </section>
          ) : (
            <>
              <h2>{view.message}</h2>
              {gift && view.output && (
                <>
                  <Movie
                    gift
                    {...view}
                    output={view.output}
                    finished={() => finish(true)}
                    played={() => {
                      if (!played) {
                        watch(true);
                        void api("watch", { scope }).catch((e) => {
                          watch(false);
                          error(e.message);
                        });
                      }
                    }}
                  />
                  {view.closing && <blockquote>{view.closing}</blockquote>}
                  <small>
                    {t(
                      "Watch in full screen on a TV. Replay while your link is active.",
                      "Sieh dir den Film im Vollbild auf dem Fernseher an. Solange der Link gültig ist, kannst du ihn erneut abspielen.",
                    )}
                  </small>
                  <div className="row">
                    {view.download && (
                      <a
                        download
                        className="btn"
                        href={media(view.output, true, true)}
                      >
                        {t("Download MP4", "MP4 herunterladen")}
                      </a>
                    )}
                    {view.book && (
                      <button
                        className="plain"
                        onClick={() => {
                          document.querySelector("video")?.pause();
                          read(!reading);
                        }}
                      >
                        {reading
                          ? t("Close memory book", "Erinnerungsbuch schließen")
                          : t("Read your memory book", "Erinnerungsbuch lesen")}
                      </button>
                    )}
                    {view.share && url && (
                      <button
                        className="plain"
                        onClick={async () => {
                          try {
                            if (navigator.share)
                              await navigator.share({
                                title: brand,
                                text:
                                  t(
                                    "A private film for you",
                                    "Ein privater Film für dich",
                                  ) +
                                  " · " +
                                  brand,
                                url,
                              });
                            else {
                              await navigator.clipboard.writeText(url);
                              copy(true);
                            }
                          } catch (e) {
                            if ((e as Error).name !== "AbortError")
                              window.prompt(
                                t(
                                  "Copy private link",
                                  "Privaten Link kopieren",
                                ),
                                url,
                              );
                          }
                        }}
                      >
                        {copied
                          ? t("Copied", "Kopiert")
                          : t("Share privately", "Privat teilen")}
                      </button>
                    )}
                  </div>
                  {reading && view.book && <Reader data={view.book} gift />}
                  {view.bonus?.map((m, i) => (
                    <article className="sheet stack" key={i}>
                      {m.photo && (
                        <img
                          alt={t("Family memory", "Familienerinnerung")}
                          className="chosen"
                          src={giftAsset(m.photo)}
                        />
                      )}
                      {m.voice && (
                        <audio
                          style={{ maxWidth: "100%" }}
                          controls
                          src={giftAsset(m.voice)}
                        />
                      )}
                      {m.clip && (
                        <video
                          controls
                          playsInline
                          className="movie"
                          src={giftAsset(m.clip)}
                        />
                      )}
                      {m.text && <blockquote>{m.text}</blockquote>}
                    </article>
                  ))}
                </>
              )}
              {!gift && view.due && (
                <small>
                  {t("Requested by", "Gewünscht bis")}{" "}
                  {new Date(view.due).toLocaleString(locale)} ·{" "}
                  {t(
                    "Late memories are welcome too.",
                    "Auch spätere Erinnerungen sind willkommen.",
                  )}
                </small>
              )}
              {!gift && view.funding && <GuestFunding initial={view.funding} />}
              {problem}
              {(!gift || (played && view.replies)) && (
                <section className="sheet stack">
                  {sent ? (
                    <>
                      <h3>
                        {gift
                          ? t(
                              "Thank-you note saved",
                              "Dankesnachricht gespeichert",
                            )
                          : t(
                              "Sent for the organizer’s review",
                              "Zur Prüfung gesendet",
                            )}
                      </h3>
                      {gift && (
                        <button
                          className="plain"
                          disabled={busy}
                          onClick={() =>
                            flow(async () => {
                              await api("erase", { scope, erase: sent });
                              browserValue("sr-erase-" + view.output, null);
                              done("");
                              read(false);
                              show(await api<View>("view", { scope }));
                            })
                          }
                        >
                          {t(
                            "Delete my thank-you note",
                            "Meine Dankesnachricht löschen",
                          )}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {gift && ended && (
                        <h3>
                          {t(
                            "Would you like to leave a message for them?",
                            "Möchtest du noch eine Nachricht hinterlassen?",
                          )}
                        </h3>
                      )}
                      <p>
                        {gift
                          ? t(
                              "Record a private thank-you or write a few words. The organizer can review it after you send it. You can delete it from this browser.",
                              "Nimm ein persönliches Dankeschön auf oder schreib ein paar Worte. Erst wenn du sie sendest, kann die organisierende Person deine Nachricht sehen. Du kannst sie hier im Browser wieder löschen.",
                            )
                          : t(
                              "Only the organizer can review this contribution and include it in a private gift. You can’t browse the film or other messages.",
                              "Nur die organisierende Person darf deinen Beitrag prüfen und in das private Geschenk aufnehmen. Der Film und andere Nachrichten bleiben privat.",
                            )}
                      </p>
                      {!gift && view.chapters?.length ? (
                        <div className="stack">
                          <label>
                            {t("Chapter (optional)", "Kapitel (optional)")}
                            <select
                              value={chapter}
                              onChange={(e) => choose(e.target.value)}
                            >
                              <option value="">
                                {t("A personal wish", "Persönlicher Wunsch")}
                              </option>
                              {view.chapters.map((ch) => (
                                <option
                                  key={ch.title}
                                  value={ch.title}
                                  disabled={ch.reserved}
                                >
                                  {ch.title}
                                  {ch.reserved
                                    ? " · " + t("Claimed", "Reserviert")
                                    : ""}
                                </option>
                              ))}
                            </select>
                          </label>
                          {chapter && mine !== chapter && (
                            <button
                              className="plain"
                              disabled={busy}
                              onClick={() => claim(chapter)}
                            >
                              {t("Claim chapter", "Kapitel reservieren")}
                            </button>
                          )}
                          {mine && (
                            <button
                              className="plain"
                              disabled={busy}
                              onClick={() => claim("")}
                            >
                              {t("Release chapter", "Kapitel freigeben")} ·{" "}
                              {mine}
                            </button>
                          )}
                        </div>
                      ) : null}
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={rights}
                          onChange={() => permit(!rights)}
                          disabled={busy || capturing}
                        />
                        {t(rightsCopy)}
                      </label>
                      <label>
                        {gift
                          ? t("Your thank-you", "Dein Dankeschön")
                          : t("Your memory", "Deine Erinnerung")}
                        <textarea
                          maxLength={160}
                          value={text}
                          onChange={(e) => say(e.target.value)}
                          disabled={busy}
                        />
                      </label>
                      {!gift && (
                        <>
                          <Photos
                            add={(f) => select(f[0])}
                            label={
                              photo
                                ? t(
                                    "Photo selected · Change",
                                    "Foto ausgewählt · Ändern",
                                  )
                                : t(
                                    "Add a photo (optional)",
                                    "Foto hinzufügen (optional)",
                                  )
                            }
                            disabled={!rights || busy}
                          />
                          {photoURL && (
                            <img
                              className="chosen"
                              src={photoURL}
                              alt={t("Review photo", "Foto prüfen")}
                            />
                          )}
                        </>
                      )}
                      <Voice
                        key={version}
                        disabled={!rights || busy || videoActive}
                        onRecording={sound}
                        onFile={record}
                        label={voice ? "Rerecord" : "Record"}
                      />
                      {voiceURL && (
                        <>
                          <audio
                            controls
                            style={{ maxWidth: "100%" }}
                            src={voiceURL}
                          />
                          <button
                            className="plain"
                            disabled={busy}
                            onClick={() => record(undefined)}
                          >
                            {t("Remove recording", "Aufnahme entfernen")}
                          </button>
                        </>
                      )}
                      <VideoInput
                        key={"clip" + version}
                        file={clip}
                        onFile={film}
                        disabled={!rights || busy || audioActive}
                        onRecording={video}
                      />
                      {gift && view.book && (
                        <label className="check">
                          <input
                            type="checkbox"
                            disabled={busy}
                            checked={include}
                            onChange={() => agree(!include)}
                          />
                          {t(
                            "Allow this reply as the last page of the private book. Anyone with access may save a copy.",
                            "Diese Antwort darf als letzte Seite ins private Buch. Alle mit Zugriff können eine Kopie speichern.",
                          )}
                        </label>
                      )}
                      {(hasMessage || capturing) && (
                        <button
                          className="plain"
                          disabled={busy}
                          onClick={resetMessage}
                        >
                          {t(
                            "Cancel and clear message",
                            "Abbrechen und Nachricht löschen",
                          )}
                        </button>
                      )}
                      <button
                        className="btn"
                        disabled={busy || capturing || !rights || !hasMessage}
                        onClick={submit}
                      >
                        {busy
                          ? t("Sending…", "Wird gesendet …")
                          : gift
                            ? t("Send thank-you", "Dankeschön senden")
                            : t("Send to organizer", "Beitrag senden")}
                      </button>
                    </>
                  )}
                </section>
              )}
            </>
          ))}
      </div>
    </main>
  );
}
