"use client";
import { useLocale } from "@/app/locale";
import { browserValue } from "@/lib/client";
import { useState } from "react";
import {
  enabled,
  defaultMarket,
  durationLabel,
  offers,
  price,
  planName,
  clock,
  type Tier,
} from "@/lib/catalog";
import { estimate, minimumHold } from "@/lib/timeline";
import { Print } from "./interactive";
export function Planner() {
  const { t, href, locale } = useLocale();
  // The worked example below totals two minutes.
  const [tier, select] = useState<Tier>("extended");
  const [n, set] = useState([12, 15, 15, 2, 12, 1, 18, 6]);
  const [photos, opening, ending, voices, voice, extras, extra, hold] = n;
  const middle = Math.max(0, photos - Number(opening > 0) - Number(ending > 0));
  const over = Array.from({ length: Math.min(middle, voices) }, () => voice),
    messages = Array.from({ length: extras }, () => extra);
  const o = offers[tier];
  const seconds = estimate(photos, opening, ending, over, messages, Math.max(hold, minimumHold(o)));
  const fixes = [
    photos < o.min
      ? t("Add ") + (o.min - photos) + t(" photos.")
      : photos > o.max
        ? t("Remove ", "Entferne ") + (photos - o.max) + t(" photos.")
        : "",
    voices > middle
      ? t("Only ") + middle + t(" middle photos can carry these clips.")
      : "",
    extras + voices > o.notes
      ? t("Reduce to ") + o.notes + t(" recordings.")
      : "",
    seconds < o.from
      ? t("Add ") + (o.from - seconds) + t(" seconds of real material.")
      : seconds > o.to
        ? t("Trim ") + (seconds - o.to) + t(" seconds.")
        : "",
    opening !== 15 ? t("The editor uses a 15-second opening.") : "",
  ].filter(Boolean);
  const plan =
    photos +
    t(" photos · ") +
    (extras + voices) +
    t(" voice notes · ") +
    clock(seconds) +
    t(" planned");
  return (
    <div className="planner form">
      <div className="planGrid">
        <label>
          {t("Edition")}
          <select value={tier} onChange={(e) => select(e.target.value as Tier)}>
            {enabled.map((k) => (
              <option key={k} value={k}>
                {planName(offers[k].name, locale)} ·{" "}
                {price(k, defaultMarket(locale), locale)}
              </option>
            ))}
          </select>
        </label>
        {[
          t("Photos (including first and last)"),
          t("Opening seconds"),
          t("Closing seconds"),
          t("Clips over middle photos"),
          t("Seconds per clip"),
          t("Separate voice messages"),
          t("Seconds per message"),
          t("Seconds per middle photo", "Sekunden pro Foto im Mittelteil"),
        ].map((t, i) => (
          <label key={t}>
            {t}
            <input
              type="number"
              min={i === 7 ? minimumHold(o) : 0}
              max={i === 0 ? 80 : 60}
              value={i === 7 ? Math.max(hold, minimumHold(o)) : n[i]}
              onChange={(e) =>
                set(
                  n.map((x, j) =>
                    j === i
                      ? Math.min(
                          i === 0 ? 80 : 60,
                          Math.max(0, Math.floor(+e.target.value)),
                        )
                      : x,
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
      <div className="sheet stack">
        <div className="eyebrow">{t("Estimated running time")}</div>
        <h2 aria-live="polite">{clock(seconds)}</h2>
        <strong>
          {o.min}–{o.max} {t("photos ·")} {durationLabel(o)}{" "}
          {t("seconds · up to")} {o.notes} {t("recordings")}
        </strong>
        {fixes.length ? (
          <ul>
            {fixes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : (
          <p>{t("This plan fits the edition.")}</p>
        )}
        <a
          className="btn"
          href={href("/studio?edition=" + tier)}
          onClick={() => browserValue("sr-plan", plan)}
        >
          {t("Use this plan")}
        </a>
        <Print />
      </div>
    </div>
  );
}
export function Practice() {
  const { t, de } = useLocale();
  const [answer, type] = useState("");
  return (
    <div className="form sheet stack">
      <label>
        {t("What did they do that made an ordinary day easier?")}
        <textarea
          value={answer}
          placeholder={t("You always…")}
          maxLength={120}
          onChange={(e) => type(e.target.value)}
        />
      </label>
      <p aria-live="polite">
        {answer.trim()
          ? (de ? "„" : "“") +
            answer.trim() +
            t(" I still remember that. Happy birthday.”")
          : t("Try the line out loud. The words stay on this page.")}
      </p>
      <button
        className="btn dark small"
        disabled={!answer.trim()}
        onClick={() => type("")}
      >
        {t("Try another detail")}
      </button>
    </div>
  );
}
