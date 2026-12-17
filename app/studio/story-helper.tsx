"use client";
import { useLocale } from "@/app/locale";
import { useState } from "react";
import { api } from "@/lib/client";
import type { Scene } from "@/lib/timeline";
import type { Tools } from "./board";
export function StoryHelper({ d, p, run, edit, flush }: Tools) {
  const { t } = useLocale();
  const [permission, allow] = useState(false),
    [message, explain] = useState(""),
    [suggestions, show] = useState<Scene[]>([]);
  const [original, remember] = useState("");
  const valid = original === JSON.stringify(d.scenes);
  return (
    <details className="guests">
      <summary>
        {t("Suggest a cut ·")}{" "}
        {p.ai ? t("AI story editor") : t("Local story editor")}
      </summary>
      <p>
        {t(
          "Start with the opening you kept. Check pacing and select exact words from the other memories. Your voice recordings, opening and locked scenes stay unchanged.",
        )}
      </p>
      {p.ai ? (
        <label className="check">
          <input
            type="checkbox"
            checked={permission}
            onChange={(e) => allow(e.target.checked)}
          />
          {t(
            "Send only unlocked written lines, chapter labels and timing to fal.ai (OpenRouter) for this suggestion.",
          )}
        </label>
      ) : (
        <p>
          {t(
            "The local adapter keeps your exact lines and uses a reading-time estimate.",
          )}
        </p>
      )}
      <button
        className="btn dark small"
        disabled={p.ai && !permission}
        onClick={() =>
          run(async () => {
            await flush();
            const result = await api<{ message: string; scenes: Scene[] }>(
              "ai",
              { operation: "cut", permission: permission || !p.ai },
            );
            remember(JSON.stringify(d.scenes));
            explain(result.message);
            show(result.scenes);
          })
        }
      >
        {t("Suggest edits")}
      </button>
      {message && (
        <p className="mt-4" role="status">
          {t(message)}
        </p>
      )}
      {valid && suggestions.length > 0 && (
        <>
          {suggestions.map((s, i) =>
            s.line !== d.scenes[i].line || s.hold !== d.scenes[i].hold ? (
              <p key={s.id}>
                {i + 1} · {s.hold} {t("s ·")} {s.line}
              </p>
            ) : null,
          )}
          <div className="row">
            <button
              className="plain"
              onClick={() => {
                edit({ ...d, scenes: suggestions, datesReviewed: false });
                show([]);
                explain("Check and approve the changed scenes.");
              }}
            >
              {t("Apply and review")}
            </button>
            <button
              className="plain"
              onClick={() => {
                show([]);
                explain("");
              }}
            >
              {t("Keep my cut")}
            </button>
          </div>
        </>
      )}
    </details>
  );
}
