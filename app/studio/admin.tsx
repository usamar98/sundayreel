"use client";
import { useState } from "react";
import { LanguageSwitch, useLocale } from "../locale";
import { Logo } from "../ui";
import { api } from "@/lib/client";
import { enabled, offers, planName, clock, type Tier } from "@/lib/catalog";
import type { Studio } from "@/lib/model";

export function AdminLogin({ active }: { active: boolean }) {
  const { t, href } = useLocale();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="studio">
      <header className="mast wrap">
        <Logo />
        <LanguageSwitch />
      </header>
      <main className="work wrap">
        <div className="centered sheet stack">
          <div className="eyebrow">
            {t("Private studio", "Privates Studio")}
          </div>
          <h1>{t("Admin test", "Admin-Test")}</h1>
          {active ? (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                try {
                  await api("admin-login", { email });
                  setSent(true);
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <p>
                {t(
                  "Verify your admin email to open a separate film and try delivery without payment.",
                  "Bestätige deine Admin-E-Mail, um einen eigenen Testfilm zu öffnen und die Übergabe ohne Zahlung auszuprobieren.",
                )}
              </p>
              <label>
                {t("Admin email", "Admin-E-Mail")}
                <input
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSent(false);
                  }}
                />
              </label>
              <button type="submit" className="btn" disabled={busy}>
                {sent
                  ? t("Send again", "Erneut senden")
                  : t("Send sign-in link", "Anmeldelink senden")}
              </button>
              {sent && !error && (
                <p role="status">
                  {t(
                    "If the address matches, check your inbox. The link expires in 15 minutes.",
                    "Wenn die Adresse stimmt, schau in dein Postfach. Der Link ist 15 Minuten gültig.",
                  )}
                </p>
              )}
              {error && <p role="alert">{error}</p>}
            </form>
          ) : (
            <p>
              {t(
                "Admin test mode is off.",
                "Der Admin-Testmodus ist deaktiviert.",
              )}
            </p>
          )}
          <a href={href("/studio")}>
            {t("Open regular Studio", "Normales Studio öffnen")}
          </a>
        </div>
      </main>
    </div>
  );
}

export function AdminTools({
  p,
  tier,
  choose,
  busy,
  toggle,
  logout,
  regular,
  service,
}: {
  p: Studio;
  tier: Tier;
  choose?: (value: Tier) => void;
  busy: boolean;
  toggle: (value: boolean) => void;
  logout: () => void;
  regular: () => void;
  service: "ready" | "offline" | "unconfigured";
}) {
  const { t, locale } = useLocale();
  return (
    <aside className="adminTools" aria-label={t("Admin test", "Admin-Test")}>
      <div className="row">
        <strong>
          {t("Admin test · No payment", "Admin-Test · Ohne Zahlung")}
        </strong>
        <button className="plain" disabled={busy} onClick={regular}>
          {t("Open regular Studio", "Normales Studio öffnen")}
        </button>
        <button className="plain" disabled={busy} onClick={logout}>
          {t("Sign out of test", "Vom Test abmelden")}
        </button>
      </div>
      {choose && (
        <label>
          {t("Test edition", "Testversion")}
          <select
            disabled={busy}
            value={tier}
            onChange={(e) => choose(e.target.value as Tier)}
          >
            {enabled.map((id) => (
              <option key={id} value={id}>
                {planName(offers[id].name, locale)} · {clock(offers[id].from)}{" "}
                min
              </option>
            ))}
          </select>
        </label>
      )}
      <div>
        {p.adminAIAvailable ? (
          <label className="check">
            <input
              type="checkbox"
              disabled={busy}
              checked={!!p.adminAI}
              onChange={(e) => toggle(e.target.checked)}
            />
            {t(
              "Allow fal AI for this film · uses paid credits",
              "fal-KI für diesen Film zulassen · verbraucht kostenpflichtiges Guthaben",
            )}
          </label>
        ) : (
          <small>
            {t("fal AI is not configured.", "fal-KI ist nicht eingerichtet.")}
          </small>
        )}
        <small>
          {t(
            "The hosted worker uses Trigger.dev to process this cut and its selected media. Keep test links private.",
            "Der Online-Worker verarbeitet diesen Schnitt und die ausgewählten Medien über Trigger.dev. Halte Testlinks privat.",
          )}
        </small>
      </div>
      {service !== "ready" && (
        <small role="status">
          {service === "offline"
            ? t(
                "No worker has checked in. Retry the preview in five minutes or check the Trigger.dev runs.",
                "Kein Worker hat sich gemeldet. Versuche die Vorschau in fünf Minuten erneut oder prüfe die Läufe auf Trigger.dev.",
              )
            : t(
                "Check the preview reserve and daily budget before rendering.",
                "Prüfe das Vorschau- und Tagesbudget vor dem Export.",
              )}
        </small>
      )}
    </aside>
  );
}
