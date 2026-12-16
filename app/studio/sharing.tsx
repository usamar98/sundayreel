"use client";
import { useState } from "react";
import { api, media } from "@/lib/client";
import { append } from "@/lib/timeline";
import type { Studio } from "@/lib/model";
import type { Tools } from "./board";
import { Sun } from "../ui";
type Props = Pick<Tools, "p" | "run" | "refresh">;
function LinkBox({ url }: { url: string }) {
  const [copy, set] = useState(false);
  return (
    <div>
      <input
        aria-label="Private link"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set(true);
          } catch {
            set(false);
            window.prompt("Copy your private link", url);
          }
        }}
      >
        {copy ? "Copied" : "Copy private link"}
      </button>
    </div>
  );
}
export function Share({
  j,
  p,
  run,
  refresh,
}: Props & { j: Studio["jobs"][number] }) {
  const [url, link] = useState(""),
    [qr, code] = useState(""),
    [message, write] = useState("For " + p.draft.name + ", with love."),
    [pin, protect] = useState(""),
    [release, schedule] = useState(""),
    [download, allow] = useState(false);
  const grant = p.grants.find((g) => g.kind === "gift");
  return (
    <section className="sheet stack">
      <h3>Wrap the gift</h3>
      <label>
        Dedication
        <textarea
          maxLength={160}
          value={message}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <label>
        Reveal at (your local time, optional)
        <input
          type="datetime-local"
          value={release}
          onChange={(e) => schedule(e.target.value)}
        />
      </label>
      <label>
        Optional 4–8 digit PIN
        <input
          inputMode="numeric"
          type="password"
          maxLength={8}
          autoComplete="new-password"
          value={pin}
          onChange={(e) => protect(e.target.value)}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={download}
          onChange={() => allow(!download)}
        />
        Show download button. A viewer can still save a copy.
      </label>
      <button
        className="btn"
        onClick={() =>
          run(async () => {
            const { key } = await api<{ key: string }>("grant", {
              kind: "gift",
              id: j.id,
              message,
              release: release ? new Date(release).getTime() : 0,
              pin,
              download,
            });
            const url = location.origin + "/gift#" + key;
            link(url);
            const QR = await import("qrcode");
            code(await QR.toDataURL(url, { width: 360, margin: 3 }));
            await refresh();
          })
        }
      >
        {grant ? "Replace gift link" : "Create private gift link"}
      </button>
      <small>
        Copy the link or print the card now. We keep only a hash. A replacement
        revokes the previous link. Share a PIN separately.
      </small>
      {grant && (
        <button
          className="plain danger"
          onClick={() =>
            run(async () => {
              await api("revoke", { kind: "gift" });
              link("");
              await refresh();
            })
          }
        >
          Revoke gift link
        </button>
      )}
      {url && grant?.job === j.id && (
        <>
          <LinkBox url={url} />
          <div className="giftCard">
            <Sun />
            <h3>{grant.message}</h3>
            <p>Scan to open your film</p>
            <img
              width={220}
              height={220}
              alt="QR code for this private film"
              src={qr}
            />
            <small>
              Open by {new Date(grant.expires).toLocaleDateString()}
            </small>
          </div>
          <button className="btn dark" onClick={() => window.print()}>
            Print QR gift card
          </button>
        </>
      )}
    </section>
  );
}
export function Guests({ d, p, run, edit, flush, refresh }: Tools) {
  const [question, write] = useState(
      "Which little habit would you recognize anywhere?",
    ),
    [url, link] = useState(""),
    [photo, select] = useState("");
  const pending = p.queue.filter((c) => c.state === "pending").length;
  const active = p.grants.find((g) => g.kind === "invite");
  return (
    <details open={d.group || undefined} className="guests">
      <summary>Invite family (optional) · {pending} waiting for review</summary>
      <div className="workGrid">
        <div className="stack">
          <label>
            Ask one question
            <textarea
              maxLength={160}
              value={question}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <label>
            Organizer deadline (
            {Intl.DateTimeFormat().resolvedOptions().timeZone})
            <input
              type="datetime-local"
              value={d.deadline}
              onChange={(e) =>
                edit({
                  ...d,
                  deadline: e.target.value,
                  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                })
              }
            />
          </label>
          <button
            className="btn dark small"
            onClick={() =>
              run(async () => {
                await flush();
                const { key } = await api<{ key: string }>("grant", {
                  kind: "invite",
                  message: question,
                });
                link(location.origin + "/contribute#" + key);
                await refresh();
              })
            }
          >
            {active ? "Replace contribution link" : "Create contribution link"}
          </button>
          {active && (
            <>
              <small>
                One private link. Anyone with it can submit, never browse. A
                replacement disables the old link.
              </small>
              {url && <LinkBox url={url} />}
              <button
                className="plain"
                onClick={() =>
                  run(async () => {
                    await api("revoke", { kind: "invite" });
                    link("");
                    await refresh();
                  })
                }
              >
                Revoke invitation
              </button>
            </>
          )}
        </div>
        <div>
          <h3>Family messages</h3>
          <p>
            {!p.queue.length ? "No replies yet. " : ""}You can finish without
            waiting. Later messages can be a private text bonus or part of a
            revised cut.
          </p>
          <button
            className="plain"
            onClick={() =>
              run(async () => {
                await flush();
                await refresh();
              })
            }
          >
            Check for messages
          </button>
          <label>
            Use this photo for another perspective
            <select value={photo} onChange={(e) => select(e.target.value)}>
              <option value="">Opening photo</option>
              {d.scenes.map((s, i) => (
                <option value={s.photo} key={s.id}>
                  Photo {i + 1}
                </option>
              ))}
            </select>
          </label>
          {p.queue.map((c) => (
            <div className="sheet" key={c.id}>
              <strong>
                {c.kind === "thanks" ? "Thank-you note" : c.state}
                {d.deadline && c.at > new Date(d.deadline).getTime()
                  ? " · Late"
                  : ""}
              </strong>
              {c.photo && <img alt="Guest submission" src={media(c.photo)} />}
              {c.voice && <audio controls src={media(c.voice)} />}
              <p>{c.text}</p>
              {c.state === "pending" && c.kind !== "thanks" && (
                <>
                  <button
                    className="plain"
                    onClick={() =>
                      run(async () => {
                        await flush();
                        await api("moderate", { choice: "approved", id: c.id });
                        const state = await refresh();
                        const updated = append(
                          d,
                          c.photo || photo || d.scenes[0].photo,
                          c.text,
                          state.assets.find((a) => a.id === c.voice),
                        );
                        if (d.scenes.length > 1)
                          updated.scenes.splice(
                            d.scenes.length - 1,
                            0,
                            updated.scenes.pop()!,
                          );
                        edit(updated);
                        await flush();
                      })
                    }
                  >
                    Approve and add scene
                  </button>
                  {c.text && (
                    <button
                      className="plain"
                      onClick={() =>
                        run(async () => {
                          await api("moderate", { choice: "bonus", id: c.id });
                          await refresh();
                        })
                      }
                    >
                      Share text as gift bonus
                    </button>
                  )}
                </>
              )}
              {c.state !== "approved" && (
                <button
                  className="plain danger"
                  onClick={() =>
                    run(async () => {
                      await api("moderate", { choice: "discard", id: c.id });
                      await refresh();
                    })
                  }
                >
                  Discard
                </button>
              )}
            </div>
          ))}
          <button
            className="plain"
            onClick={(e) => {
              e.currentTarget.closest("details")!.open = false;
              document.querySelector(".finish")?.scrollIntoView();
            }}
          >
            Finish with what I have
          </button>
        </div>
      </div>
    </details>
  );
}
