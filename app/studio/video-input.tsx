"use client";
import { useState, useRef, useEffect } from "react";
import { Video, Upload, Square } from "lucide-react";
import { useLocale } from "../locale";
import { limits } from "@/lib/catalog";

export function useFileURL(file?: File) {
  const [url, load] = useState("");
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    load(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file ? url : "";
}

type Props = {
  disabled?: boolean;
  file?: File;
  onFile: (file?: File) => void;
  onRecording?: (v: boolean) => void;
};
function Camera({ disabled, onFile, onRecording, file }: Props) {
  const { t } = useLocale();
  const video = useRef<HTMLVideoElement>(null);
  const capture = useRef<{ recorder: MediaRecorder; stop: () => void } | null>(
    null,
  );
  const [recording, set] = useState(false),
    [requesting, request] = useState(false),
    [notice, warn] = useState("");
  const waiting = useRef(0);
  const status = useRef(onRecording);
  useEffect(() => {
    status.current = onRecording;
  }, [onRecording]);
  function cancel() {
    waiting.current++;
    capture.current?.stop();
    if (video.current) video.current.srcObject = null;
    request(false);
    set(false);
    status.current?.(false);
  }
  useEffect(
    () => () => {
      waiting.current++;
      capture.current?.stop();
      status.current?.(false);
    },
    [],
  );
  useEffect(() => {
    if (disabled) cancel();
  }, [disabled]);

  function select(file: File) {
    warn("");
    if (file.size > limits.maxBytes) {
      warn(t("Choose a video under 20 MB.", "Wähle ein Video unter 20 MB."));
      return;
    }
    onFile(file);
  }
  async function start() {
    if (disabled || requesting || recording) return;
    const n = ++waiting.current;
    warn("");
    request(true);
    status.current?.(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 540 },
          frameRate: { ideal: 24 },
        },
      });
      if (n !== waiting.current || !video.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.current.srcObject = stream;
      const recorder = new MediaRecorder(stream, {
        videoBitsPerSecond: 2000000,
      });
      const chunks: Blob[] = [];
      const timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 29500);
      capture.current = {
        recorder,
        stop: () => {
          clearTimeout(timer);
          recorder.onstop = null;
          if (recorder.state !== "inactive") recorder.stop();
          recorder.stream.getTracks().forEach((t) => t.stop());
          capture.current = null;
        },
      };
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        if (waiting.current !== n) return;
        cancel();
        if (!chunks.length) {
          warn(
            t(
              "The recording was empty. Please try again.",
              "Die Aufnahme ist leer. Versuch es bitte noch einmal.",
            ),
          );
          return;
        }
        select(
          new File(
            chunks,
            recorder.mimeType.includes("mp4") ? "memory.mp4" : "memory.webm",
            { type: recorder.mimeType },
          ),
        );
      };
      recorder.onerror = () => {
        cancel();
        warn(
          t(
            "Video recording stopped. Please try again.",
            "Die Videoaufnahme wurde unterbrochen. Versuch es noch einmal.",
          ),
        );
      };
      recorder.start();
      request(false);
      set(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (waiting.current === n) {
        cancel();
        warn(
          t(
            "Camera unavailable. Upload a clip or write a message.",
            "Die Kamera ist nicht verfügbar. Lade ein Video hoch oder schreib eine Nachricht.",
          ),
        );
      }
    }
  }
  return (
    <div className="stack">
      <small>
        {t(
          "Up to 30 seconds · 20 MB · MP4, MOV or WebM. Recording uses your camera and microphone.",
          "Bis zu 30 Sekunden · 20 MB · MP4, MOV oder WebM. Für die Aufnahme brauchen wir deine Kamera und dein Mikrofon.",
        )}
      </small>
      <video
        ref={video}
        aria-label={t("Camera preview", "Kameravorschau")}
        style={{ display: recording ? "block" : "none" }}
        autoPlay
        playsInline
        muted
        className="movie"
      />
      <div className="row">
        {recording ? (
          <button
            type="button"
            className="plain"
            onClick={() => capture.current?.recorder.stop()}
          >
            <Square size={16} />
            {t("Stop video", "Video stoppen")}
          </button>
        ) : (
          <button
            type="button"
            className="plain"
            disabled={requesting || disabled}
            onClick={start}
          >
            <Video size={17} />
            {file
              ? t("Retake video", "Neu aufnehmen")
              : t("Record video", "Video aufnehmen")}
          </button>
        )}
        {recording || requesting ? (
          <button type="button" className="plain" onClick={cancel}>
            {t("Cancel recording", "Aufnahme abbrechen")}
          </button>
        ) : (
          <label className={"picker mini " + (disabled ? "inactive" : "")}>
            <Upload size={17} />
            {t("Upload video", "Video hochladen")}
            <input
              type="file"
              disabled={disabled}
              accept="video/mp4,video/quicktime,video/webm,.mov,.m4v"
              aria-label={t("Upload video", "Video hochladen")}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) select(f);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {notice && <small role="alert">{notice}</small>}
    </div>
  );
}

export function VideoInput(props: Props) {
  const { t } = useLocale();
  const [open, toggle] = useState(false);
  const url = useFileURL(props.file);
  return (
    <>
      <details onToggle={(e) => toggle(e.currentTarget.open)}>
        <summary>{t("Add a short video", "Kurzes Video hinzufügen")}</summary>
        {open && <Camera {...props} />}
      </details>
      {props.file && url && (
        <>
          <video
            className="movie"
            playsInline
            controls
            src={url}
            aria-label={t("Review video", "Video prüfen")}
          />
          <button
            type="button"
            disabled={props.disabled}
            className="plain"
            onClick={() => props.onFile(undefined)}
          >
            {t("Remove video", "Video entfernen")}
          </button>
        </>
      )}
    </>
  );
}
