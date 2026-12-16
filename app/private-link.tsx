"use client";
import { useState, useEffect } from "react";
import { api, browserValue } from "@/lib/client";
import { Movie, Voice, Photos, sendFile, rightsCopy } from "./studio/inputs";
import { Logo, Sun } from "./ui";
import "./studio/studio.css";
type View = {
  output?: string;
  download?: boolean;
  vtt?: string;
  burn?: boolean;
  message: string;
  bonus?: string[];
};
export default function PrivateLink({ scope }: { scope: "invite" | "gift" }) {
  const [view, show] = useState<View>(),
    [needsPin, ask] = useState(false),
    [pin, write] = useState(""),
    [err, error] = useState(""),
    [busy, set] = useState(false);
  const [open, reveal] = useState(false),
    [played, watch] = useState(false),
    [text, say] = useState(""),
    [rights, permit] = useState(false);
  const [photo, select] = useState<File>(),
    [voice, record] = useState<File>(),
    [sent, done] = useState(""),
    [url, listen] = useState("");
  const gift = scope === "gift";
  async function enter(pin: string) {
    try {
      error("");
      if (location.hash) {
        const g = await api<{ scope: string; pin?: boolean }>("open", {
          key: location.hash.slice(1),
          pin,
        });
        if (g.pin) {
          ask(true);
          return;
        }
        if (g.scope !== scope) throw Error("Use the original link.");
        history.replaceState(null, "", location.pathname);
      }
      ask(false);
      const data = await api<View>("view", { scope });
      show(data);
      if (gift) done(browserValue("sr-erase-" + data.output) || "");
    } catch (e) {
      error((e as Error).message);
    }
  }
  useEffect(() => {
    void enter("");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!voice) return;
    const src = URL.createObjectURL(voice);
    listen(src);
    return () => URL.revokeObjectURL(src);
  }, [voice]);
  const submit = async () => {
    set(true);
    error("");
    try {
      const a = photo ? await sendFile(photo, scope) : undefined,
        v = voice ? await sendFile(voice, scope) : undefined;
      const res = await api<{ erase: string }>("contribute", {
        scope,
        rights,
        text,
        photo: a?.id,
        voice: v?.id,
      });
      done(res.erase);
      if (gift) browserValue("sr-erase-" + view?.output, res.erase);
    } catch (e) {
      error((e as Error).message);
    } finally {
      set(false);
    }
  };
  return (
    <main className="wrap work narrow">
      <Logo />
      <div className="mt-12 stack">
        {needsPin && (
          <>
            <label>
              Gift PIN
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <button className="btn" onClick={() => enter(pin)}>
              Unlock
            </button>
          </>
        )}
        {!needsPin && !view && !err && <p>Checking this private link…</p>}
        {err && (
          <div className="alert" role="alert">
            {err}
          </div>
        )}
        {view && (
          <>
            {gift && !open ? (
              <section className="giftCard">
                <Sun />
                <h1>{view.message}</h1>
                <button className="btn mx-auto" onClick={() => reveal(true)}>
                  Open your film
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
                      played={() => {
                        if (!played) {
                          watch(true);
                          void api("watch", { scope }).catch(() =>
                            watch(false),
                          );
                        }
                      }}
                    />
                    <p>
                      Use the full-screen control to watch on a TV. Replay
                      whenever you like while your link is active.
                    </p>
                    {view.download && (
                      <a
                        download
                        className="btn"
                        href={"/api/media?gift=1&download=1&id=" + view.output}
                      >
                        Download MP4
                      </a>
                    )}
                    {view.bonus?.map((m, i) => (
                      <blockquote key={i}>{m}</blockquote>
                    ))}
                  </>
                )}
                {(!gift || played) && (
                  <section className="sheet stack">
                    {sent ? (
                      <>
                        <h3>
                          {gift
                            ? "Thank-you note saved"
                            : "Sent for the organizer’s review"}
                        </h3>
                        {gift && (
                          <button
                            className="plain"
                            onClick={async () => {
                              try {
                                await api("erase", { scope, erase: sent });
                                browserValue("sr-erase-" + view?.output, null);
                                done("");
                                record(undefined);
                              } catch (e) {
                                error((e as Error).message);
                              }
                            }}
                          >
                            Delete my thank-you note
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <p>
                          {gift
                            ? "Record a private thank-you if you’d like. The organizer can listen. Delete it here in this browser."
                            : "Only the organizer can review your contribution. You can’t browse their film. They can include it in a private gift."}
                        </p>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={rights}
                            onChange={() => permit(!rights)}
                          />
                          {rightsCopy}
                        </label>
                        {!gift && (
                          <>
                            <label>
                              Your memory
                              <textarea
                                maxLength={160}
                                value={text}
                                onChange={(e) => say(e.target.value)}
                              />
                            </label>
                            <Photos
                              add={(f) => select(f[0])}
                              label={
                                photo
                                  ? "Photo selected · Change"
                                  : "Add a photo (optional)"
                              }
                              disabled={!rights}
                            />
                          </>
                        )}
                        <Voice
                          disabled={!rights}
                          onFile={record}
                          label={voice ? "Rerecord" : "Record"}
                        />
                        {voice && url && <audio controls src={url} />}
                        <button
                          className="btn"
                          disabled={
                            busy || !rights || (!text && !voice && !photo)
                          }
                          onClick={submit}
                        >
                          {gift ? "Send thank-you" : "Send to organizer"}
                        </button>
                      </>
                    )}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
