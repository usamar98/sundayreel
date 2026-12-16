"use client";
import { browserValue } from "@/lib/client";
import { useState } from "react";
import { enabled, offers, price, clock, type Tier } from "@/lib/catalog";
import { estimate } from "@/lib/timeline";
import { Print } from "./interactive";
export function Planner() {
  const [tier, select] = useState<Tier>("family");
  const [n, set] = useState([12, 15, 15, 2, 12, 1, 18]);
  const [photos, opening, ending, voices, voice, extras, extra] = n;
  const middle = Math.max(0, photos - Number(opening > 0) - Number(ending > 0));
  const over = Array.from({ length: Math.min(middle, voices) }, () => voice),
    messages = Array.from({ length: extras }, () => extra);
  const seconds = estimate(photos, opening, ending, over, messages),
    o = offers[tier];
  const fixes = [
    photos < o.min
      ? "Add " + (o.min - photos) + " photos."
      : photos > o.max
        ? "Remove " + (photos - o.max) + " photos."
        : "",
    voices > middle
      ? "Only " + middle + " middle photos can carry these clips."
      : "",
    extras + voices > o.notes ? "Reduce to " + o.notes + " recordings." : "",
    seconds < o.from
      ? "Add " + (o.from - seconds) + " seconds of real material."
      : seconds > o.to
        ? "Trim " + (seconds - o.to) + " seconds."
        : "",
    opening !== 15 ? "The editor uses a 15-second opening." : "",
  ].filter(Boolean);
  const plan =
    photos +
    " photos · " +
    (extras + voices) +
    " voice notes · " +
    clock(seconds) +
    " planned";
  return (
    <div className="planner form">
      <div className="planGrid">
        <label>
          Edition
          <select value={tier} onChange={(e) => select(e.target.value as Tier)}>
            {enabled.map((k) => (
              <option key={k} value={k}>
                {offers[k].name} · {price(k)}
              </option>
            ))}
          </select>
        </label>
        {[
          "Photos (including first and last)",
          "Opening seconds",
          "Closing seconds",
          "Clips over middle photos",
          "Seconds per clip",
          "Separate voice messages",
          "Seconds per message",
        ].map((t, i) => (
          <label key={t}>
            {t}
            <input
              type="number"
              min="0"
              max={i === 0 ? 80 : 60}
              value={n[i]}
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
        <div className="eyebrow">Estimated running time</div>
        <h2 aria-live="polite">{clock(seconds)}</h2>
        <strong>
          {o.min}–{o.max} photos · {o.from}–{o.to} seconds · up to {o.notes}{" "}
          recordings
        </strong>
        {fixes.length ? (
          <ul>
            {fixes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : (
          <p>This plan fits the edition.</p>
        )}
        <a
          className="btn"
          href={"/studio?edition=" + tier}
          onClick={() => browserValue("sr-plan", plan)}
        >
          Use this plan
        </a>
        <Print />
      </div>
    </div>
  );
}
export function Practice() {
  const [answer, type] = useState("");
  return (
    <div className="form sheet stack">
      <label>
        What did they do that made an ordinary day easier?
        <textarea
          value={answer}
          placeholder="You always…"
          maxLength={120}
          onChange={(e) => type(e.target.value)}
        />
      </label>
      <p aria-live="polite">
        {answer.trim()
          ? "“" + answer.trim() + " I still remember that. Happy birthday.”"
          : "Try the line out loud. The words stay on this page."}
      </p>
      <button
        className="btn dark small"
        disabled={!answer.trim()}
        onClick={() => type("")}
      >
        Try another detail
      </button>
    </div>
  );
}
