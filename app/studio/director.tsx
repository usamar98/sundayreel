"use client";
import { useState } from "react";
import { Film, LoaderCircle } from "lucide-react";
import { useLocale } from "../locale";
import { Movie } from "./inputs";
import { clock } from "@/lib/catalog";
import type { Studio } from "@/lib/model";
import type { Draft } from "@/lib/timeline";

export function DirectorPanel({
  p,
  d,
  seconds,
  busy,
  ready,
  narrated,
  generate,
  approve,
}: {
  p: Studio;
  d: Draft;
  seconds: number;
  busy: boolean;
  ready: boolean;
  narrated: boolean;
  generate: () => void;
  approve: (id: string) => void;
}) {
  const { t } = useLocale();
  const [consent, allow] = useState(false);
  const [watched, view] = useState(false);
  const [approved, accept] = useState(false);
  const job = p.jobs.find(
    (j) => j.kind === "proof" && j.director && j.status !== "cancelled",
  );
  const single = d.scenes.every((s) => !s.pair && !s.clip);
  const pending = job && ["running", "queued"].includes(job.status);
  if (
    (!p.director && !job) ||
    p.jobs.some((j) => j.kind === "final" && j.status !== "cancelled")
  )
    return null;
  const changed = job && job.hash !== "director:" + p.hash;
  return (
    <section className="sheet stack" id="director">
      <small className="eyebrow">
        <Film size={15} /> MiniMax H3 Max Reference Director · {clock(seconds)}
      </small>
      <h3>
        {t("A fully AI-generated film", "Ein vollständig KI-generierter Film")}
      </h3>
      {pending ? (
        <p className="progress" role="status">
          <LoaderCircle className="spin" />
          {job.status === "queued"
            ? t("Waiting for the media worker")
            : !job.done
              ? t(
                  "Filming your story. You can return later.",
                  "Dein Film entsteht. Du kannst später zurückkommen.",
                )
              : t(
                  "Finishing picture and sound",
                  "Bild und Ton werden fertiggestellt",
                ) +
                " · " +
                job.done +
                "/" +
                job.total}
        </p>
      ) : changed ? (
        <p>
          {t(
            "This version belongs to an earlier storyboard. Undo your changes to return to it, or export the photo film.",
            "Diese Fassung gehört zu einem früheren Storyboard. Mache deine Änderungen rückgängig oder exportiere den Fotofilm.",
          )}
        </p>
      ) : job?.output ? (
        <>
          <Movie
            output={job.output}
            vtt={job.vtt}
            language={d.language}
            burn={job.burn}
            played={() => view(true)}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => accept(e.target.checked)}
            />
            {t(
              "I’ve checked the faces, movements and sound and approve this film.",
              "Ich habe Gesichter, Bewegungen und Ton geprüft und gebe den Film frei.",
            )}
          </label>
          <button
            className="btn"
            disabled={busy || !watched || !approved || !ready}
            onClick={() => approve(job.id)}
          >
            {t("Use this film for my gift", "Diesen Film verschenken")}
          </button>
        </>
      ) : (
        <>
          {job?.status === "failed" && (
            <p role="alert">
              {t(
                "The recording stopped. Your original cut is safe.",
                "Die Aufnahme wurde unterbrochen. Deine ursprüngliche Fassung ist sicher.",
              )}
            </p>
          )}
          {!p.director || (job?.attempts ?? 0) >= 2 ? (
            <p>
              {t(
                "You can still export your photo film.",
                "Du kannst deinen Fotofilm weiterhin exportieren.",
              )}
            </p>
          ) : !single ? (
            <p>
              {t(
                "Use single photographs for a fully generated film. Remove clips and comparisons, or keep them in the photo film.",
                "Für einen KI-Film brauchst du einzelne Fotos. Entferne Clips und Vergleiche oder behalte sie im Fotofilm.",
              )}
            </p>
          ) : (
            <>
              <p>
                {t(
                  "Generate every scene from your story and up to nine photos, selected across your storyboard. Faces and details can change. Review the result before sharing. One AI version is included.",
                  "Alle Szenen entstehen aus deiner Geschichte und bis zu neun über das Storyboard verteilten Fotos. Gesichter und Details können sich verändern. Prüfe den Film vor dem Teilen. Eine KI-Fassung ist enthalten.",
                )}
              </p>
              <label className="check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => allow(e.target.checked)}
                />
                {t(
                  "Allow fal and MiniMax to process these photos and scene texts for this film.",
                  "fal und MiniMax dürfen diese Fotos und Szenentexte für diesen Film verarbeiten.",
                )}
                {narrated &&
                  t(
                    " I also agree to ElevenLabs reading eligible lines.",
                    " Ich stimme auch dem Vorlesen geeigneter Texte durch ElevenLabs zu.",
                  )}
              </label>
              {p.adminTest && (
                <small>
                  {t(
                    "Admin test uses paid fal credits. Estimated video cost",
                    "Dieser Test verbraucht fal-Guthaben. Geschätzte Videokosten",
                  )}{" "}
                  · US${(seconds * 0.05).toFixed(2)}
                </small>
              )}
              <button
                className="btn"
                disabled={busy || !ready || !consent}
                onClick={() => {
                  allow(false);
                  generate();
                }}
              >
                {job
                  ? t("Retry AI film", "KI-Film erneut erstellen")
                  : t("Generate my AI film", "KI-Film erstellen")}
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
