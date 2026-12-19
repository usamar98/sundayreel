"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Reader } from "../book";
import { album } from "../examples/memory-book/sample";
import { useLocale } from "../locale";
import { measure } from "@/lib/client";

function Listen({ note }: { note: string }) {
  const { de, t, locale } = useLocale();
  const [voice, select] = useState<SpeechSynthesisVoice>(),
    [speaking, set] = useState(false),
    [failed, fail] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    function list() {
      const voices = synth
        .getVoices()
        .filter((v) => v.localService && v.lang.startsWith(de ? "de" : "en"));
      select(voices.find((v) => v.lang === locale) ?? voices[0]);
    }
    function stop() {
      if (current.current) {
        current.current = null;
        synth.cancel();
        set(false);
      }
    }
    list();
    synth.addEventListener("voiceschanged", list);
    document.addEventListener("play", stop, true);
    return () => {
      stop();
      synth.removeEventListener("voiceschanged", list);
      document.removeEventListener("play", stop, true);
    };
  }, [de, locale]);
  if (!voice) return null;
  return (
    <button
      className="plain"
      onClick={() => {
        if (speaking) {
          speechSynthesis.cancel();
          set(false);
          return;
        }
        document
          .querySelectorAll<HTMLMediaElement>("audio,video")
          .forEach((el) => el.pause());
        const utterance = new SpeechSynthesisUtterance(note);
        current.current = utterance;
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.92;
        utterance.onend = () => {
          if (current.current === utterance) {
            current.current = null;
            set(false);
          }
        };
        utterance.onerror = (e) => {
          if (current.current === utterance) {
            current.current = null;
            set(false);
            fail(e.error !== "canceled" && e.error !== "interrupted");
          }
        };
        set(true);
        fail(false);
        speechSynthesis.speak(utterance);
      }}
    >
      <Volume2 size={16} />
      {speaking
        ? t("Stop reading", "Vorlesen stoppen")
        : failed
          ? t("Try again", "Erneut versuchen")
          : t(
              "Listen to the note · device voice",
              "Notiz vorlesen · Gerätestimme",
            )}
    </button>
  );
}
export default function AlbumPreview({ dance }: { dance: boolean }) {
  const { de, t, href } = useLocale();
  const [page, set] = useState(1);
  const onPage = useCallback((i: number) => {
    set(i);
    measure("album_turn");
  }, []);
  const data = album(dance, de),
    note = data.pages[page]?.back;
  const slug = dance ? "kitchen-dance" : "first-pancake";
  return (
    <div data-embedded-book="">
      <Reader data={data} initial={1} onPage={onPage} />
      <div className="albumMore">
        {note && <Listen note={note} />}
        <a
          className="plain"
          href={href(
            "/examples/memory-book?story=" + slug + "&page=" + (page + 1),
          )}
        >
          {t("Open the full book", "Buch groß öffnen")} ↗
        </a>
      </div>
    </div>
  );
}
