"use client";

import { useState } from "react";
import { Clapperboard } from "lucide-react";
import { useLocale } from "../locale";
import { api, media } from "@/lib/client";
import { limits } from "@/lib/catalog";
import type { Scene } from "@/lib/timeline";
import type { Tools } from "./board";

export function PhotoMotion({
  s,
  p,
  flush,
  run,
  refresh,
  change,
}: Pick<Tools, "p" | "flush" | "run" | "refresh"> & {
  s: Scene;
  change: (v: Partial<Scene>) => void;
}) {
  const { t } = useLocale();
  const [consent, allow] = useState(false);
  const [model, selectModel] = useState<"minimax" | "muse">("minimax");
  const current = p.motions.filter((m) => m.photo === s.photo).at(-1);
  const max = limits.motionPhotos[p.draft.tier];
  const remaining =
    max - p.motions.filter((m) => m.status !== "failed").length;
  const waiting = current?.status === "running" || current?.status === "queued";
  if (s.clip || s.pair || (!p.motionEnabled && !current)) return null;
  return (
    <details
      className="photoMotion"
      onToggle={(event) => {
        const panel = event.currentTarget;
        if (!panel.open) {
          panel.querySelector("video")?.pause();
          allow(false);
        }
      }}
    >
      <summary>
        <Clapperboard size={17} />{" "}
        {t("Animate this photo", "Dieses Foto animieren")} ·{" "}
        {waiting
          ? t("In progress", "In Arbeit")
          : current?.asset
            ? t("Review", "Ansehen")
            : "0:05"}
      </summary>
      <div className="stack">
        {current?.asset ? (
          <>
            <video
              className="movie"
              controls
              preload="metadata"
              muted
              playsInline
              src={media(current.asset)}
              aria-label={t("AI motion preview", "Vorschau der KI-Animation")}
            />
            <small>
              {t(
                "Look closely at faces and hands. Use the clip only if it feels right. You can detach it later.",
                "Achte auf Gesichter und Hände. Übernimm den Clip nur, wenn er für dich stimmt. Du kannst ihn später entfernen.",
              )}
            </small>
            <button
              type="button"
              className="btn small"
              onClick={() =>
                run(async () => {
                  await flush();
                  const result = await api<{ id: string }>("motion", {
                    operation: "approve",
                    scene: s.id,
                    job: current.id,
                  });
                  await refresh();
                  change({ clip: result.id, hold: Math.max(5, s.hold) });
                })
              }
            >
              {t("Use this animation", "Animation übernehmen")}
            </button>
            <button
              type="button"
              className="plain"
              onClick={(e) =>
                e.currentTarget.closest("details")?.removeAttribute("open")
              }
            >
              {t("Keep the still photo", "Standbild behalten")}
            </button>
          </>
        ) : waiting ? (
          <p role="status">
            {t(
              "Creating a silent clip. You can keep editing while it processes. The photo stays in your film until you approve the clip.",
              "Ein stummer Clip entsteht. Du kannst weiterarbeiten. Bis zur Freigabe bleibt das Foto in deinem Film.",
            )}
          </p>
        ) : !p.email ? (
          <p>
            {t(
              "Confirm your recovery email below to unlock photo animation.",
              "Bestätige unten deine E-Mail-Adresse, um Fotos zu animieren.",
            )}
          </p>
        ) : !p.motionEnabled ||
          remaining <= 0 ||
          p.motions.length >= max + 2 ? (
          <small>
            {t(
              "No more animations are available for this film.",
              "Für diesen Film sind keine weiteren Animationen verfügbar.",
            )}
          </small>
        ) : (
          <>
            {current?.status === "failed" && (
              <p role="status">
                {t(
                  "The clip could not be created. Your original photo is safe.",
                  "Der Clip konnte nicht erstellt werden. Dein Originalfoto ist unverändert.",
                )}
              </p>
            )}
            <label>
              {t("Motion style", "Animationsstil")}
              <select value={model} onChange={e => {
                selectModel(e.target.value === "muse" ? "muse" : "minimax");
                allow(false);
              }}>
                <option value="minimax">{t("Slow push in", "Sanfte Kamerafahrt")} · MiniMax H3 Max Turbo</option>
                {p.motionModels?.includes("muse") &&
                  <option value="muse">{t("Candid moment", "Natürlicher Augenblick")} · Meta Muse Video 2</option>}
              </select>
            </label>
            <small>
              {t(
                "Add a subtle blink, a change of gaze or a gentle camera move. AI can change details. Preview the result before adding it.",
                "Ein Blinzeln, ein Blick zur Seite oder eine sanfte Kamerafahrt. KI kann Details verändern. Prüfe den Clip vor der Freigabe.",
              )}{" "}
              {remaining} {t("remaining.", "übrig.")}
            </small>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => allow(e.target.checked)}
              />
              {t(
                "Everyone pictured has agreed to share this photo with fal.ai and the selected model provider for animation. I have guardian consent for children.",
                "Alle abgebildeten Personen stimmen der Animation durch fal.ai und den gewählten Modellanbieter zu. Für Kinder liegt die Zustimmung der Sorgeberechtigten vor.",
              )}
            </label>
            <button
              type="button"
              className="btn small"
              disabled={!consent}
              onClick={() =>
                run(async () => {
                  await flush();
                  await api("motion", {
                    operation: "animate",
                    model,
                    permission: consent,
                    scene: s.id,
                    photo: s.photo,
                    retry: current?.id,
                  });
                  allow(false);
                  await refresh();
                })
              }
            >
              {t("Create a 5-second clip", "5-Sekunden-Clip erstellen")}
            </button>
          </>
        )}
      </div>
    </details>
  );
}
