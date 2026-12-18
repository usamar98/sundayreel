"use client";
import { useLocale } from "@/app/locale";
import type { Draft } from "@/lib/timeline";
import { voiceOf } from "@/lib/voiceover";

export function VoiceChoice({
  draft,
  change,
  showLanguage = true,
  recorded = false,
  available,
}: {
  draft: Draft;
  change: (patch: Partial<Draft>) => void;
  showLanguage?: boolean;
  recorded?: boolean;
  available: boolean;
}) {
  const { t } = useLocale();
  return (
    <div className="voiceChoice">
      {showLanguage && (
        <label>
          {t("Film language", "Filmsprache")}
          <select
            value={draft.language ?? "en"}
            onChange={(e) =>
              change({ language: e.target.value as Draft["language"] })
            }
          >
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
      )}
      <label>
        {t("AI narrator", "KI-Stimme")}
        <select
          value={voiceOf(draft) ?? "off"}
          onChange={(e) =>
            change({ narration: e.target.value as Draft["narration"] })
          }
        >
          <option disabled={!available} value="female">
            {t("Female voice", "Weiblich")}
          </option>
          <option disabled={!available} value="male">
            {t("Male voice", "Männlich")}
          </option>
          <option value="off">{t("No AI voice", "Ohne KI")}</option>
        </select>
      </label>
      <small>
        {!available
          ? t(
              "New AI readings are unavailable. Keep your saved takes or choose “No AI voice” to use music, captions and your own recordings.",
              "Neue KI-Aufnahmen sind gerade nicht verfügbar. Behalte deine gespeicherten Aufnahmen oder wähle „Ohne KI“ für Musik, Untertitel und eigene Aufnahmen.",
            )
          : recorded
            ? t(
                "Your recording plays here. The narrator can read other scenes without recordings.",
                "Hier hörst du deine Aufnahme. Die KI-Stimme kann andere Szenen ohne Aufnahme vorlesen.",
              )
            : voiceOf(draft)
              ? t(
                  "The narrator reads your words as written. Your recordings always take priority.",
                  "Die Stimme liest deinen Text unverändert vor. Deine Aufnahmen haben immer Vorrang.",
                )
              : t(
                  "Keep your captions, music and any recordings.",
                  "Untertitel, Musik und eigene Aufnahmen bleiben erhalten.",
                )}
      </small>
    </div>
  );
}

export function NarrationNotice({ full }: { full: boolean }) {
  const { t } = useLocale();
  return (
    <small className="voiceNotice">
      {full
        ? t(
            "By previewing with AI, you allow fal.ai and ElevenLabs to read the written lines in scenes without audio. Your photos and recordings stay private.",
            "Mit der KI-Vorschau erlaubst du fal.ai und ElevenLabs, die Texte der Szenen ohne Ton vorzulesen. Fotos und Aufnahmen bleiben privat.",
          )
        : t(
            "By previewing with AI, you allow fal.ai and ElevenLabs to read your opening text. Only the text is sent.",
            "Mit der KI-Vorschau erlaubst du fal.ai und ElevenLabs, deinen Einstieg vorzulesen. Nur der Text wird übermittelt.",
          )}
    </small>
  );
}
