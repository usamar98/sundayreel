"use client";
import { uiLanguage } from "@/lib/locales";
import { translator } from "@/lib/translations";
import { useLocale } from "@/app/locale";
import { useEffect, useState, useRef } from "react";
import { Mic, Square, Upload, ImagePlus, Play, Pause } from "lucide-react";
import { api, media, sampleKey } from "@/lib/client";
import { limits, clock } from "@/lib/catalog";
import { timeline, type Asset, type Draft } from "@/lib/timeline";
export const rightsCopy =
  "I’m 18 or older and have permission to use these images and voices, including guardian permission for children.";
export type Who = "owner" | "gift" | "invite";
// Keep progress local to this browser tab and never expose filenames or private URLs.
const progress = new EventTarget();
function announce(value: number | null) {
  progress.dispatchEvent(new CustomEvent("transfer", { detail: value }));
}
export function UploadMeter() {
  const { t } = useLocale();
  const [value, set] = useState<number | null>(null);
  useEffect(() => {
    const change = (event: Event) =>
      set((event as CustomEvent<number | null>).detail);
    progress.addEventListener("transfer", change);
    return () => progress.removeEventListener("transfer", change);
  }, []);
  if (value === null) return null;
  return (
    <div className="transferProgress" role="status">
      {value === 100
        ? t("Checking your file…", "Datei wird geprüft …")
        : t("Uploading", "Hochladen") + " · " + value + "%"}
      <progress
        max={100}
        value={value === 100 ? undefined : value}
        aria-label={t("Upload progress", "Fortschritt beim Hochladen")}
      />
    </div>
  );
}
export async function sendFile(file: File, scope: Who = "owner", clip = false) {
  const { t } = translator(uiLanguage());
  if (file.size > limits.maxBytes)
    throw Error(t("Please choose a file under 20 MB."));
  const { id, url } = await api<{ id: string; url?: string }>("ticket", {
    bytes: file.size,
    clip,
    scope,
    rights: true,
  });
  announce(0);
  try {
    const sent = await new Promise<boolean>((finish) => {
      const request = new XMLHttpRequest();
      request.open("PUT", url || "/api/upload");
      request.timeout = 180000;
      if (url)
        request.setRequestHeader(
          "Content-Type",
          file.type || "application/octet-stream",
        );
      else {
        request.setRequestHeader("X-Upload", id);
        request.setRequestHeader("X-Scope", scope);
        request.setRequestHeader("X-Reel-Sample", sampleKey());
      }
      request.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0)
          announce(Math.min(99, Math.floor((e.loaded / e.total) * 100)));
      };
      request.onload = () =>
        finish(request.status >= 200 && request.status < 300);
      request.onerror =
        request.ontimeout =
        request.onabort =
          () => finish(false);
      request.send(file);
    }).catch(() => false);
    if (!sent) throw Error(t("Upload interrupted. Retry this file."));
    announce(100);
    return await api<Asset>("complete", { id, scope });
  } finally {
    announce(null);
  }
}
export function Photos({
  add,
  multiple = false,
  disabled = false,
  label = "Choose one photo",
}: {
  add: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const { t } = useLocale();
  return (
    <label className={"picker " + (disabled ? "inactive" : "")}>
      <ImagePlus size={23} />
      {t(label)}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) add(files);
          e.target.value = "";
        }}
      />
    </label>
  );
}
// Store browser recordings as PCM WAV for reliable duration and cross-browser decoding.
async function wav(blob: Blob) {
  const ctx = new AudioContext({ sampleRate: 24000 });
  try {
    const data = (
      await ctx.decodeAudioData(await blob.arrayBuffer())
    ).getChannelData(0);
    const count = Math.min(data.length, 60 * ctx.sampleRate);
    const bytes = new DataView(new ArrayBuffer(44 + count * 2));
    function text(n: number, s: string) {
      for (let i = 0; i < s.length; i++) bytes.setUint8(n + i, s.charCodeAt(i));
    }
    text(0, "RIFF");
    bytes.setUint32(4, 36 + count * 2, true);
    text(8, "WAVEfmt ");
    bytes.setUint32(16, 16, true);
    bytes.setUint16(20, 1, true);
    bytes.setUint16(22, 1, true);
    bytes.setUint32(24, ctx.sampleRate, true);
    bytes.setUint32(28, ctx.sampleRate * 2, true);
    bytes.setUint16(32, 2, true);
    bytes.setUint16(34, 16, true);
    text(36, "data");
    bytes.setUint32(40, count * 2, true);
    for (let i = 0; i < count; i++)
      bytes.setInt16(
        44 + i * 2,
        Math.round(Math.max(-1, Math.min(1, data[i])) * 32767),
        true,
      );
    return new File([bytes], "voice.wav", { type: "audio/wav" });
  } finally {
    await ctx.close();
  }
}
export function Voice({
  disabled = false,
  onFile,
  onRecording,
  label = "Record",
  max = 60,
}: {
  disabled?: boolean;
  onFile: (f: File) => void;
  onRecording?: (active: boolean) => void;
  label?: string;
  max?: number;
}) {
  const { t } = useLocale();
  const rec = useRef<MediaRecorder | null>(null);
  const attempt = useRef(0);
  const [recording, set] = useState(false),
    [warning, warn] = useState("");
  useEffect(
    () => () => {
      attempt.current++;
      if (rec.current) {
        rec.current.onstop = null;
        rec.current.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  async function record() {
    if (rec.current?.state === "recording") {
      rec.current.stop();
      return;
    }
    let stream: MediaStream | undefined;
    const generation = ++attempt.current;
    try {
      warn("");
      onRecording?.(true);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (attempt.current !== generation) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const m = new MediaRecorder(stream);
      rec.current = m;
      const chunks: Blob[] = [];
      m.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      const timer = setTimeout(() => {
        if (m.state === "recording") m.stop();
      }, max * 1000);
      m.onstop = async () => {
        clearTimeout(timer);
        set(false);
        m.stream.getTracks().forEach((t) => t.stop());
        try {
          const result = await wav(new Blob(chunks, { type: m.mimeType }));
          if (attempt.current === generation) onFile(result);
        } catch {
          warn("The recording was too short. Try again or upload a file.");
        } finally {
          if (attempt.current === generation) onRecording?.(false);
        }
      };
      m.start();
      set(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (attempt.current === generation) onRecording?.(false);
      warn("Microphone unavailable. You can still type or upload a recording.");
    }
  }
  return (
    <div>
      <div className="row">
        <button
          className="plain"
          disabled={disabled && !recording}
          onClick={record}
        >
          {recording ? (
            <>
              <Square size={16} fill="currentColor" />
              {t("Stop recording")}
            </>
          ) : (
            <>
              <Mic size={17} />
              {t(label)}
            </>
          )}
        </button>
        <label
          className={"picker mini " + (disabled || recording ? "inactive" : "")}
        >
          <Upload size={16} />
          {t("Upload audio")}
          <input
            aria-label={t("Upload audio")}
            type="file"
            disabled={disabled || recording}
            accept="audio/*,.m4a,.webm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {warning && <p role="status">{t(warning)}</p>}
    </div>
  );
}
export function Movie({
  language = "en",
  output,
  vtt,
  burn,
  gift = false,
  played,
  finished,
}: {
  language?: "en" | "de";
  output: string;
  vtt?: string;
  burn?: boolean;
  gift?: boolean;
  played?: () => void;
  finished?: () => void;
}) {
  return (
    <video
      key={output}
      className="movie"
      controls
      controlsList={gift ? "nodownload" : undefined}
      playsInline
      preload="metadata"
      src={media(output, false, gift)}
      onPlaying={played}
      onEnded={finished}
    >
      {vtt && (
        <track
          kind="captions"
          label={language === "de" ? "Deutsch" : "English"}
          srcLang={language}
          default={!burn}
          src={media(vtt, false, gift)}
        />
      )}
    </video>
  );
}
function CutVideo({
  id,
  time,
  playing,
  muted,
  length,
}: {
  id: string;
  time: number;
  playing: boolean;
  muted: boolean;
  length: number;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => {
      const span = Math.min(el.duration || 0, length);
      if (!span) return;
      const at = Math.max(time, 0);
      el.style.opacity = String(
        Math.min(1, at / 0.34, Math.max(0, (span - at) / 0.45)),
      );
      if (Math.abs(el.currentTime - Math.min(at, span)) > 0.24)
        el.currentTime = Math.min(at, span);
      if (playing && at < span && el.paused) void el.play().catch(() => {});
      if (!playing || at >= span) el.pause();
    };
    sync();
    el.addEventListener("loadedmetadata", sync);
    return () => el.removeEventListener("loadedmetadata", sync);
  }, [playing, time, length]);
  return (
    <video
      aria-hidden="true"
      ref={ref}
      playsInline
      muted={muted}
      preload="metadata"
      src={media(id)}
    />
  );
}
export function BrowserCut({
  d,
  played,
  activity,
}: {
  d: Draft;
  played: () => void;
  activity?: (v: boolean) => void;
}) {
  const { t: translate } = useLocale();
  const [t, setT] = useState(0),
    [on, toggle] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const cuts = timeline(d),
    end = cuts.at(-1)!.end;
  const index = Math.min(
    cuts.filter((c) => c.end <= t).length,
    cuts.length - 1,
  );
  const s = cuts[index];
  const ease = (n: number) => (n <= 0 ? 0 : n >= 1 ? 1 : n * n * (3 - 2 * n));
  const views = cuts.slice(Math.max(0, index - 1), index + 2);
  useEffect(() => {
    if (!on) return;
    let prev = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const diff = (now - prev) / 1000;
      prev = now;
      setT((t) => Math.min(end, t + diff));
    }, 100);
    return () => clearInterval(interval);
  }, [on, end]);
  useEffect(() => {
    if (t >= end) {
      toggle(false);
      activity?.(false);
    }
  }, [t, end, activity]);
  const audible = on && !s.muted && s.voice && t - s.start < s.audioLength;
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    if (audible) {
      const target = s.trim + Math.max(0, t - s.start);
      if (el.paused || Math.abs(el.currentTime - target) > 0.28)
        el.currentTime = target;
      if (el.paused) void el.play().catch(() => {});
    } else el.pause();
  }, [s.voice, s.trim, s.start, t, audible]);
  return (
    <div className="browserCut">
      <button
        aria-label={on ? translate("Pause preview") : translate("Play preview")}
        onClick={() => {
          if (!on) {
            if (t >= end) setT(0);
            played();
          }
          activity?.(!on);
          toggle(!on);
        }}
      >
        {views.map((shot) => {
          const i = cuts.indexOf(shot);
          const u = ease((t - shot.start + 0.65) / (shot.length + 1.3));
          const reverse = i % 3 === 1 && shot.chapter !== "Dedication";
          const beat = reverse ? 1 - u : u;
          const half =
            cuts[i - 1]?.chapter !== shot.chapter
              ? 0.64
              : d.tone === "Funny"
                ? 0.26
                : 0.48;
          const opacity = !i ? 1 : ease(0.5 + (0.5 * (t - shot.start)) / half);
          const motion =
            shot.zoom === 1 ? 0.936 + 0.064 * beat : 1 + 0.11 * beat;
          return (
            <span className="rush" key={shot.id} style={{ opacity }}>
              {(shot.pair ? [shot.photo, shot.pair] : [shot.photo]).map(
                (id, j) => (
                  <span className="plate" key={j}>
                    {shot.zoom === 1 && (
                      <img src={media(id)} className="matte" alt="" />
                    )}
                    <img
                      src={media(id)}
                      alt=""
                      className="camera"
                      style={{
                        objectFit: shot.zoom === 1 ? "contain" : "cover",
                        transformOrigin: shot.x + "% " + shot.y + "%",
                        objectPosition: shot.x + "% " + shot.y + "%",
                        rotate: shot.rotation + "deg",
                        scale: shot.zoom,
                        transform: "scale(" + motion + ")",
                        filter: shot.color
                          ? "saturate(1.2) brightness(1.07)"
                          : undefined,
                      }}
                    />
                  </span>
                ),
              )}
              {shot.clip && shot === s && (
                <CutVideo
                  key={shot.clip}
                  id={shot.clip}
                  muted={s.muted || !!s.voice}
                  time={t - s.start}
                  playing={on}
                  length={shot.length}
                />
              )}
            </span>
          );
        })}
        {!s.start && (
          <strong style={{ opacity: ease((4.6 - t) / 0.95) }}>{d.name}</strong>
        )}
        <span
          className="draftLine"
          style={{
            opacity: Math.min(
              t ? ease((t - s.start) / 0.19) : 1,
              ease((s.end - t) / 0.18),
            ),
          }}
        >
          {s.line}
        </span>
        <i className={on ? "during" : ""}>
          {on ? <Pause /> : <Play fill="currentColor" />}
        </i>
      </button>
      <div className="row">
        <span>{clock(t)}</span>
        <input
          aria-label={translate("Preview position")}
          type="range"
          min={0}
          step={0.1}
          max={end}
          value={t}
          onChange={(e) => setT(Number(e.target.value))}
        />
        <span>{clock(end)}</span>
      </div>
      {s.voice && <audio ref={audio} src={media(s.voice)} />}
    </div>
  );
}
