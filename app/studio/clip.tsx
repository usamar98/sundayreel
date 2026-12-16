"use client";
import { useState } from "react";
import { media } from "@/lib/client";
import { useLocale } from "../locale";
import type { Scene } from "@/lib/timeline";
import type { Tools } from "./board";
import { sendFile } from "./inputs";
import { VideoInput } from "./video-input";

export function SceneClip({
  s,
  change,
  run,
  refresh,
}: Pick<Tools, "run" | "refresh"> & {
  s: Scene;
  change: (v: Partial<Scene>) => void;
}) {
  const { t } = useLocale();
  const [file, pick] = useState<File>(),
    [recording, record] = useState(false);
  return (
    <div className="stack">
      {(s.clip || file) && (
        <small>
          {t(
            "The video plays up to the scene length, followed by the photo if time remains. A voice note takes priority over clip audio. In the book you can also play the clip separately.",
            "Das Video läuft höchstens so lang wie die Szene. Bleibt Zeit, folgt das Foto. Eine Sprachnachricht hat Vorrang vor dem Videoton. Im Buch kannst du das Video auch separat abspielen.",
          )}
        </small>
      )}
      {s.clip && (
        <>
          <video
            className="movie"
            controls
            preload="metadata"
            playsInline
            src={media(s.clip)}
            aria-label={t("Scene video", "Video der Szene")}
          />
          <button
            type="button"
            className="plain"
            disabled={s.locked}
            onClick={() => change({ clip: undefined })}
          >
            {t("Detach scene video", "Video von der Szene lösen")}
          </button>
        </>
      )}
      {!s.locked && (
        <>
          <VideoInput file={file} onFile={pick} onRecording={record} />
          {file && (
            <>
              <small>
                {t(
                  "Review before adding. Your media permissions also apply to this clip.",
                  "Prüfe die Aufnahme bitte vorher. Auch für dieses Video brauchst du die Erlaubnis aller Beteiligten.",
                )}
              </small>
              <button
                type="button"
                className="btn small"
                disabled={recording}
                onClick={() =>
                  run(async () => {
                    const a = await sendFile(file, "owner", true);
                    await refresh();
                    change({
                      clip: a.id,
                      hold:
                        s.chapter === "Opening"
                          ? s.hold
                          : Math.max(s.hold, Math.ceil(a.seconds)),
                    });
                    pick(undefined);
                  })
                }
              >
                {t("Use this video", "Dieses Video verwenden")}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
