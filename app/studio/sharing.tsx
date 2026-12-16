"use client";
import { useState } from "react";
import { api, media } from "@/lib/client";
import { append } from "@/lib/timeline";
import { activeTerms, brand } from "@/lib/catalog";
import type { Studio, Contribution } from "@/lib/model";
import type { Tools } from "./board";
import { Sun } from "../ui";
import { OwnerFunding } from "../funding";
import { useLocale } from "../locale";
import { Share2, Copy } from "lucide-react";
type Props = Pick<Tools, "p" | "run" | "refresh">;
function localDateInput(at?: number) {
  if (!at) return "";
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function LinkBox({ url, gift = false }: { url: string; gift?: boolean }) {
  const { t } = useLocale();
  const subject = gift
    ? t("A private film for you", "Ein privater Film für dich")
    : t(
        "Add a memory to our family film",
        "Eine Erinnerung für unseren Familienfilm",
      );
  const message = subject + " · " + brand;
  const [copied, copy] = useState(false);
  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      copy(true);
    } catch {
      copy(false);
      window.prompt(
        t("Copy your private link", "Kopiere deinen privaten Link"),
        url,
      );
    }
  }
  return (
    <div>
      <input
        aria-label={t("Private link", "Privater Link")}
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <div className="row">
        <button className="plain" onClick={copyUrl}>
          <Copy size={16} />
          {copied
            ? t("Copied", "Kopiert")
            : t("Copy private link", "Privaten Link kopieren")}
        </button>
        {typeof navigator !== "undefined" && !!navigator.share && (
          <button
            className="plain"
            onClick={async () => {
              try {
                await navigator.share({ title: brand, text: message, url });
              } catch (e) {
                if ((e as Error).name !== "AbortError") await copyUrl();
              }
            }}
          >
            <Share2 size={16} />
            {t("Share privately", "Privat teilen")}
          </button>
        )}
        <a
          className="plain"
          href={
            "mailto:?subject=" +
            encodeURIComponent(message) +
            "&body=" +
            encodeURIComponent(message + "\n\n" + url)
          }
        >
          {t("Email", "E-Mail")}
        </a>
      </div>
      <small>
        {t(
          "Send this link to people you trust, by email, WhatsApp or a private message.",
          "Schicke den Link nur an Menschen, denen du vertraust. Zum Beispiel per E-Mail, WhatsApp oder privater Nachricht.",
        )}
      </small>
    </div>
  );
}
export function Share({
  j,
  p,
  run,
  refresh,
}: Props & { j: Studio["jobs"][number] }) {
  const { t, locale, href } = useLocale(),
    terms = activeTerms(p);
  const grant = p.grants.find((g) => g.kind === "gift");
  const mine = grant?.job === j.id ? grant : undefined;
  const [url, link] = useState(""),
    [qr, code] = useState(""),
    [recipient, name] = useState(
      mine?.recipient || j.deliveryRecipient || p.draft.name,
    ),
    [message, write] = useState(mine?.message || ""),
    [closing, close] = useState(mine?.closing || ""),
    [cover, choose] = useState(
      mine ? mine.cover || "" : j.coverOptions?.[0] || "",
    ),
    [pin, protect] = useState(""),
    [removePin, clearPin] = useState(false),
    [release, schedule] = useState(localDateInput(grant?.release)),
    [download, allow] = useState(!!mine?.download),
    [share, permit] = useState(!!mine?.share);
  const defaultNote =
    t("For ", "Für ") + recipient + t(", with love.", ", von Herzen.");
  return (
    <section className="sheet stack">
      <h3>{t("Wrap the gift", "Geschenk verpacken")}</h3>
      <label>
        {t("Recipient name", "Für wen ist das Geschenk?")}
        <input
          value={recipient}
          maxLength={48}
          onChange={(e) => name(e.target.value)}
        />
      </label>
      <label>
        {t("Dedication", "Widmung")}
        <textarea
          maxLength={160}
          value={message}
          placeholder={defaultNote}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <label>
        {t("Cover photograph", "Titelbild")}
        <select value={cover} onChange={(e) => choose(e.target.value)}>
          <option value="">{t("No cover photo", "Ohne Titelbild")}</option>
          {j.coverOptions?.map((id, i) => (
            <option value={id} key={id}>
              {t("Photo", "Foto")} {i + 1}
            </option>
          ))}
        </select>
      </label>
      {cover && (
        <img
          alt={t("Gift cover", "Titelbild des Geschenks")}
          className="chosen"
          style={{ maxHeight: 190 }}
          src={media(cover)}
        />
      )}
      <label>
        {t("Closing message (optional)", "Schlussworte (optional)")}
        <textarea
          maxLength={160}
          value={closing}
          onChange={(e) => close(e.target.value)}
        />
      </label>
      <label>
        {t(
          "Reveal at (your local time, optional)",
          "Öffnen ab (deine Ortszeit, optional)",
        )}
        <input
          type="datetime-local"
          value={release}
          onChange={(e) => schedule(e.target.value)}
        />
      </label>
      <label>
        {t("Optional 4–8 digit PIN", "Optionale PIN mit 4–8 Ziffern")}
        <input
          inputMode="numeric"
          type="password"
          maxLength={8}
          autoComplete="new-password"
          value={pin}
          disabled={removePin}
          onChange={(e) => protect(e.target.value)}
        />
      </label>
      {grant?.protectedByPin && (
        <>
          <small>
            {t(
              "A PIN protects your current link. Enter a PIN for the replacement or choose to remove it.",
              "Dein bisheriger Link ist PIN-geschützt. Gib eine PIN für den neuen Link ein oder entferne den Schutz bewusst.",
            )}
          </small>
          <label className="check">
            <input
              type="checkbox"
              checked={removePin}
              onChange={() => {
                protect("");
                clearPin(!removePin);
              }}
            />
            {t(
              "Replace without PIN protection",
              "Link ohne PIN-Schutz ersetzen",
            )}
          </label>
        </>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={download}
          onChange={() => allow(!download)}
        />
        {terms.offline
          ? t(
              "Allow film and offline book downloads.",
              "Film und Erinnerungsbuch zum Herunterladen freigeben.",
            )
          : t("Allow film download.", "Film zum Herunterladen freigeben.")}
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={share}
          onChange={() => permit(!share)}
        />
        {t(
          "Let the recipient share this private link from the gift.",
          "Das private Teilen des Links im Geschenk anbieten.",
        )}
      </label>
      <small>
        {t(
          "Anyone with the link and PIN can watch and may save a copy. A saved copy cannot be recalled.",
          "Wer Link und PIN hat, kann den Film ansehen und eventuell speichern. Gespeicherte Kopien kannst du nicht zurückrufen.",
        )}
      </small>
      <button
        className="btn"
        disabled={
          !recipient.trim() || !!(grant?.protectedByPin && !pin && !removePin)
        }
        onClick={() =>
          run(async () => {
            const { key, origin } = await api<{ key: string; origin: string }>(
              "grant",
              {
                kind: "gift",
                id: j.id,
                recipient,
                cover,
                message: message.trim() || defaultNote,
                closing,
                release: release ? new Date(release).getTime() : 0,
                pin,
                removePin,
                download,
                share,
              },
            );
            const url = origin + href("/gift") + "#" + key;
            link(url);
            protect("");
            clearPin(false);
            code("");
            if (terms.qr) {
              const QR = await import("qrcode");
              code(await QR.toDataURL(url, { width: 360, margin: 3 }));
            }
            await refresh();
          })
        }
      >
        {grant
          ? t("Replace gift link", "Geschenklink ersetzen")
          : t("Create private gift link", "Privaten Geschenklink erstellen")}
      </button>
      <small>
        {t(
          "Copy this link now. Replacing it disables the previous one. Send your PIN separately.",
          "Kopiere den Link jetzt. Beim Ersetzen verliert der bisherige Link seine Gültigkeit. Verschicke die PIN separat.",
        )}
      </small>
      {mine && (
        <>
          {!!mine.release && (
            <small>
              {t("Opens", "Ab")} {new Date(mine.release).toLocaleString(locale)}
            </small>
          )}
          <button
            className="plain danger"
            onClick={() =>
              run(async () => {
                await api("revoke", { kind: "gift" });
                link("");
                code("");
                await refresh();
              })
            }
          >
            {t("Revoke gift link", "Geschenklink deaktivieren")}
          </button>
          {url && (
            <>
              <LinkBox key={url} url={url} gift />
              {terms.qr && qr && (
                <>
                  <div className="giftCard">
                    <Sun />
                    <strong>{brand}</strong>
                    <h3>{mine.message}</h3>
                    <p>
                      {t(
                        "Scan to open your film",
                        "Scanne den Code für deinen Film",
                      )}
                    </p>
                    <img
                      width={220}
                      height={220}
                      alt={t(
                        "QR code for this private film",
                        "QR-Code für diesen privaten Film",
                      )}
                      src={qr}
                    />
                    <small>
                      {t("Open by", "Gültig bis")}{" "}
                      {new Date(mine.expires).toLocaleDateString(locale)}
                    </small>
                  </div>
                  <button className="btn dark" onClick={() => window.print()}>
                    {t(
                      "Print QR gift card",
                      "Geschenkkarte mit QR-Code drucken",
                    )}
                  </button>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

export function Guests({ d, p, run, edit, flush, refresh }: Tools) {
  const { t, href, locale } = useLocale(),
    terms = activeTerms(p);
  const active = p.grants.find((g) => g.kind === "invite");
  const [question, write] = useState(active?.message || ""),
    [chapters, list] = useState(active?.chapters?.join("\n") || ""),
    [url, link] = useState(""),
    [photo, select] = useState(""),
    [funding, enable] = useState(!!active?.funding);
  const defaultQuestion = t(
    "Which little habit would you recognize anywhere?",
    "Welche kleine Gewohnheit würdest du überall wiedererkennen?",
  );
  const pending = p.queue.filter((c) => c.state === "pending").length;
  const remaining =
    terms.contributions - p.queue.filter((c) => c.kind === "memory").length;
  const missing = active?.chapters?.filter(
    (chapter) => !p.queue.some((c) => c.chapter === chapter),
  );
  function decide(id: string, choice: "bonus" | "discard") {
    run(async () => {
      await api("moderate", { choice, id });
      await refresh();
    });
  }
  function addScene(c: Contribution) {
    run(async () => {
      await flush();
      if (c.state === "pending")
        await api("moderate", { choice: "approved", id: c.id });
      const state = await refresh();
      const updated = append(
        d,
        c.photo || photo || d.scenes[0].photo,
        c.text,
        state.assets.find((a) => a.id === c.voice),
      );
      const scene = updated.scenes.at(-1)!;
      if (c.clip) {
        scene.clip = c.clip;
        scene.hold = Math.max(
          scene.hold,
          Math.ceil(state.assets.find((a) => a.id === c.clip)?.seconds ?? 0),
        );
      }
      if (d.scenes.length > 1)
        updated.scenes.splice(d.scenes.length - 1, 0, updated.scenes.pop()!);
      edit(updated);
      await flush();
    });
  }
  return (
    <details open={d.group || undefined} className="guests">
      <summary>
        {t("Invite family (optional)", "Familie einladen (optional)")} ·{" "}
        {pending} {t("waiting for review", "zur Prüfung")}
      </summary>
      <div className="workGrid">
        <div className="stack">
          <label>
            {t("Ask one question", "Stell eine Frage")}
            <textarea
              maxLength={160}
              value={question}
              placeholder={defaultQuestion}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <label>
            {t(
              "Request chapters (one per line, up to six)",
              "Kapitel wünschen (bis zu sechs, eines pro Zeile)",
            )}
            <textarea
              maxLength={360}
              value={chapters}
              placeholder={t(
                "School days\nSunday lunches",
                "Schulzeit\nSonntagsessen",
              )}
              onChange={(e) => list(e.target.value)}
            />
          </label>
          <small>
            {t(
              "Everyone with this link sees the question and chapter names. Leave out private details.",
              "Alle mit dem Link sehen die Frage und die Kapitelnamen. Lass private Details bitte weg.",
            )}
          </small>
          <label>
            {t("Organizer deadline", "Abgabefrist")} (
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
          <small>
            {t(
              "Late memories can still be included. To update an invitation, replace its link.",
              "Verspätete Beiträge sind willkommen. Um eine Einladung zu ändern, ersetze den Link.",
            )}
          </small>
          {p.fundingEnabled &&
            !p.orders.some(
              (o) => o.status === "paid" || o.status === "pending",
            ) && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={funding}
                  onChange={() => enable(!funding)}
                />
                {t(
                  "Allow optional group contributions · Test payments only",
                  "Gemeinsames Schenken ermöglichen · Nur Testzahlungen",
                )}
              </label>
            )}
          <button
            className="btn dark small"
            disabled={remaining <= 0}
            onClick={() =>
              run(async () => {
                await flush();
                const { key, origin } = await api<{
                  key: string;
                  origin: string;
                }>("grant", {
                  kind: "invite",
                  message: question.trim() || defaultQuestion,
                  chapters: chapters
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                  due: d.deadline ? new Date(d.deadline).getTime() : undefined,
                  funding: p.fundingEnabled && funding,
                });
                link(origin + href("/contribute") + "#" + key);
                await refresh();
              })
            }
          >
            {active
              ? t("Replace contribution link", "Einladungslink ersetzen")
              : t("Create contribution link", "Einladungslink erstellen")}
          </button>
          <small>
            {t("Contributions left", "Weitere Beiträge möglich")} ·{" "}
            {Math.max(0, remaining)}
          </small>
          {active && (
            <>
              <small>
                {t(
                  "This private link lets people submit a memory. It never gives them access to your film or other replies. A new link disables the old one.",
                  "Mit dem privaten Link kann deine Familie Erinnerungen einreichen. Dein Film und andere Beiträge bleiben privat. Ein neuer Link ersetzt den alten.",
                )}
              </small>
              {url && <LinkBox url={url} key={url} />}
              {!!active.due && (
                <small>
                  {t("Due by", "Bis")}{" "}
                  {new Date(active.due).toLocaleString(locale)}
                </small>
              )}
              {!!missing?.length && (
                <div>
                  <strong>{t("Still missing", "Noch offen")}</strong>
                  {missing.map((ch) => (
                    <p key={ch}>
                      {ch}
                      {active.claims?.some((c) => c.chapter === ch)
                        ? " · " + t("Claimed", "Reserviert")
                        : ""}
                    </p>
                  ))}
                </div>
              )}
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
                {t("Revoke invitation", "Einladung zurückziehen")}
              </button>
            </>
          )}
          <OwnerFunding {...{ p, run, refresh }} />
        </div>
        <div className="stack">
          <h3>{t("Family messages", "Familiennachrichten")}</h3>
          <p>
            {!p.queue.length
              ? t("No replies yet. ", "Bisher keine Antworten. ")
              : ""}
            {t(
              "You can finish without waiting. Add later memories as a bonus or in a revised film.",
              "Du kannst jederzeit abschließen. Spätere Erinnerungen kannst du als Bonus oder in einer überarbeiteten Fassung ergänzen.",
            )}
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
            {t("Check for messages", "Nachrichten abrufen")}
          </button>
          <label>
            {t(
              "Use this photo for another perspective",
              "Dieses Foto für eine weitere Perspektive verwenden",
            )}
            <select value={photo} onChange={(e) => select(e.target.value)}>
              <option value="">{t("Opening photo", "Erstes Foto")}</option>
              {d.scenes.map((s, i) => (
                <option key={s.id} value={s.photo}>
                  {t("Photo", "Foto")} {i + 1}
                </option>
              ))}
            </select>
          </label>
          {p.queue.map((c) => (
            <div key={c.id} className="sheet stack">
              <strong>
                {c.kind === "thanks"
                  ? t("Thank-you note", "Dankesnachricht")
                  : c.chapter || t("Family memory", "Familienerinnerung")}{" "}
                ·{" "}
                {c.state === "pending"
                  ? t("Pending", "Zur Prüfung")
                  : c.state === "bonus"
                    ? t("Shared", "Geteilt")
                    : t("Approved", "Freigegeben")}
                {c.late ? " · " + t("Late", "Verspätet") : ""}
              </strong>
              {c.photo && (
                <img
                  alt={t("Guest submission", "Eingereichtes Foto")}
                  src={media(c.photo)}
                />
              )}
              {c.voice && (
                <audio
                  controls
                  style={{ maxWidth: "100%" }}
                  src={media(c.voice)}
                />
              )}
              {c.clip && (
                <video
                  className="movie"
                  playsInline
                  controls
                  src={media(c.clip)}
                />
              )}
              {c.text && <p>{c.text}</p>}
              {c.kind === "memory" && c.state !== "bonus" && (
                <>
                  <button
                    className="plain"
                    disabled={d.scenes.length >= 50}
                    onClick={() => addScene(c)}
                  >
                    {c.state === "pending"
                      ? t(
                          "Approve and add scene",
                          "Freigeben und Szene hinzufügen",
                        )
                      : t(
                          "Use in another scene",
                          "In einer weiteren Szene verwenden",
                        )}
                  </button>
                  {c.state === "pending" && (
                    <button
                      className="plain"
                      onClick={() => decide(c.id, "bonus")}
                    >
                      {t("Share as gift bonus", "Als Bonus im Geschenk zeigen")}
                    </button>
                  )}
                </>
              )}
              {c.kind === "thanks" &&
                c.epilogue &&
                terms.book &&
                c.state === "pending" && (
                  <>
                    <small>
                      {t(
                        "The recipient agreed to include this reply in the private book.",
                        "Die beschenkte Person hat der Aufnahme ins private Buch zugestimmt.",
                      )}
                    </small>
                    <button
                      className="plain"
                      onClick={() => decide(c.id, "bonus")}
                    >
                      {t("Add as book epilogue", "Als Nachwort einfügen")}
                    </button>
                  </>
                )}
              {c.state !== "approved" && (
                <button
                  className="plain danger"
                  onClick={() => decide(c.id, "discard")}
                >
                  {t("Discard", "Verwerfen")}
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
            {t(
              "Finish with what I have",
              "Mit den vorhandenen Beiträgen abschließen",
            )}
          </button>
        </div>
      </div>
    </details>
  );
}
