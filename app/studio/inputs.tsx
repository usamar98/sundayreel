"use client";
import { useEffect, useState, useRef } from "react";
import { Mic, Square, Upload, ImagePlus, Play, Pause } from "lucide-react";
import { api, media } from "@/lib/client";
import { limits, clock } from "@/lib/catalog";
import { timeline, type Asset, type Draft } from "@/lib/timeline";
export const rightsCopy =
  "I’m 18 or older and have permission to use these images and voices, including guardian permission for children.";
export type Who = "owner" | "gift" | "invite";
export async function sendFile(file: File, scope: Who = "owner") {
  if (file.size > limits.maxBytes)
    throw Error("Please choose a file under 20 MB.");
  const { id, url } = await api<{ id: string; url?: string }>("ticket", {
    bytes: file.size,
    scope,
    rights: true,
  });
  const r = await fetch(url || "/api/upload", {
    method: "PUT",
    headers: url
      ? { "Content-Type": file.type || "application/octet-stream" }
      : { "X-Upload": id, "X-Scope": scope },
    body: file,
  });
  if (!r.ok) throw Error("Upload interrupted. Retry this file.");
  return api<Asset>("complete", { id, scope });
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
  return (
    <label className={"picker " + (disabled ? "inactive" : "")}>
      <ImagePlus size={23} />
      {label}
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
  label = "Record",
  max = 60,
}: {
  disabled?: boolean;
  onFile: (f: File) => void;
  label?: string;
  max?: number;
}) {
  const rec = useRef<MediaRecorder | null>(null);
  const [recording, set] = useState(false),
    [warning, warn] = useState("");
  useEffect(
    () => () => {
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
    try {
      warn("");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
          onFile(await wav(new Blob(chunks, { type: m.mimeType })));
        } catch {
          warn("The recording was too short. Try again or upload a file.");
        }
      };
      m.start();
      set(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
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
              Stop recording
            </>
          ) : (
            <>
              <Mic size={17} />
              {label}
            </>
          )}
        </button>
        <label
          className={"picker mini " + (disabled || recording ? "inactive" : "")}
        >
          <Upload size={16} />
          Upload audio
          <input
            aria-label="Upload audio"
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
      {warning && <p role="status">{warning}</p>}
    </div>
  );
}
export function Movie({
  output,
  vtt,
  burn,
  gift = false,
  played,
}: {
  output: string;
  vtt?: string;
  burn?: boolean;
  gift?: boolean;
  played?: () => void;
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
    >
      {vtt && (
        <track
          kind="captions"
          label="English"
          srcLang="en"
          default={!burn}
          src={media(vtt, false, gift)}
        />
      )}
    </video>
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
        aria-label={on ? "Pause preview" : "Play preview"}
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
          aria-label="Preview position"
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
