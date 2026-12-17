"use client";
import { brand, bookName, filmName } from "@/lib/brand";
import { useLocale } from "@/app/locale";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { media } from "@/lib/client";
import {
  proposed,
  projectBook,
  type ReaderData,
  type MemoryBook,
} from "@/lib/book";
import type { Draft } from "@/lib/timeline";
declare global {
  interface Window {
    openReelBook: (
      root: HTMLElement,
      data: ReaderData,
      initial: number,
      changed?: (n: number) => void,
    ) => () => void;
  }
}
const sources = ["photo", "pair", "film", "captions", "voice", "clip"] as const;
function links(data: ReaderData, gift: boolean) {
  const copy = { ...structuredClone(data), filmName, brand };
  for (const page of copy.cover ? [copy.cover, ...copy.pages] : copy.pages)
    for (const k of sources) {
      const key = page[k];
      if (key && !key.startsWith("/"))
        page[k] = media(key, false, gift) + (gift ? "&book=1" : "");
    }
  return copy;
}
async function fetchFile(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw Error("File unavailable");
  return response;
}
async function encode(url: string) {
  const blob = await (await fetchFile(url)).blob();
  return new Promise<string>((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = fail;
    reader.readAsDataURL(blob);
  });
}
async function offline(data: ReaderData) {
  if (!data.download) return;
  const copy = structuredClone(data);
  const files = new Map<string, string>();
  const embedded: Record<string, string> = {};
  for (const page of copy.cover ? [copy.cover, ...copy.pages] : copy.pages)
    for (const k of sources) {
      const key = page[k];
      if (!key) continue;
      let id = files.get(key);
      if (!id) {
        id = "asset" + files.size;
        files.set(key, id);
        embedded[id] = await encode(key + "&download=1");
      }
      page[k] = id;
    }
  const source = async (name: string) =>
    (await fetchFile("/book/" + name)).text();
  let css = await source("reader.css");
  for (const match of [...css.matchAll(/url\((\/book\/[^)]+)\)/g)])
    css = css.replace(match[1], await encode(match[1]));
  const notices = await Promise.all(
    ["Fraunces", "DM-Sans", "Caveat"].map((k) => source(k + ".txt")),
  );
  const safe = (x: unknown) => JSON.stringify(x).replaceAll("<", "\\u003c");
  const html = `<!doctype html><html lang="${copy.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; media-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${brand} | ${copy.lang === "de" ? "Erinnerungsbuch" : "Family Memory Book"}</title><style>body{margin:0;background:#e6dac5}${css}</style><main class="rb-reader"></main><footer style="padding:0 1em 1em;text-align:center;color:#574b3d;font:1.2em Georgia,serif">${brand}</footer><script type="application/json" id="licenses">${safe(notices)}</script><script>${await source("reader.js")}
const data=${safe(copy)},files=${safe(embedded)};
for(const p of data.cover?[data.cover,...data.pages]:data.pages)for(const key of ${safe(sources)})if(p[key])p[key]=files[p[key]];
window.openReelBook(document.querySelector('main'),data);</script></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = bookName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Reader({
  data,
  gift = false,
  initial = 0,
  onPage,
  initialView,
}: {
  data: ReaderData;
  gift?: boolean;
  initial?: number;
  onPage?: (i: number) => void;
  initialView?: React.ReactNode;
}) {
  const { t, de } = useLocale();
  const root = useRef<HTMLDivElement>(null),
    pos = useRef(initial);
  const [ready, set] = useState(false),
    [err, error] = useState(false),
    [busy, save] = useState(false);
  // Only localize reader controls. Offline copies keep the approved project language.
  const json = JSON.stringify({ ...data, controls: de ? "de" : "en" });
  useEffect(() => {
    if (!root.current || !ready) return;
    return window.openReelBook(
      root.current,
      links(JSON.parse(json), gift),
      pos.current,
      (n) => {
        pos.current = n;
        onPage?.(n);
      },
    );
  }, [json, gift, ready, onPage]);
  return (
    <>
      {/* Reader CSS is shared verbatim with the self-contained download. */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/book/reader.css" precedence="reader" />
      <Script
        src="/book/reader.js"
        onReady={() => set(true)}
        onError={() => error(true)}
      />
      <div className="rb-reader" ref={root}>
        {ready ? null : initialView}
      </div>
      {gift && data.download && (
        <div className="stack">
          <small>
            {t(
              "Saved copies cannot be recalled, even if this link is revoked.",
            )}
          </small>
          <button
            type="button"
            className="plain"
            disabled={busy}
            onClick={async () => {
              save(true);
              error(false);
              try {
                await offline(links(data, true));
              } catch {
                error(true);
              } finally {
                save(false);
              }
            }}
          >
            {busy ? t("Preparing your book…") : t("Download offline book")}
          </button>
        </div>
      )}
      {err && (
        <p role="alert">
          {t(
            "The book couldn’t be loaded. Check your connection and try again.",
          )}
        </p>
      )}
    </>
  );
}
type Spread = MemoryBook["spreads"][number];
export function BookEditor({
  d,
  edit,
  output,
  vtt,
  previewOnly = false,
}: {
  d: Draft;
  edit: (d: Draft) => void;
  output?: string;
  vtt?: string;
  previewOnly?: boolean;
}) {
  const { t } = useLocale();
  const [reading, read] = useState(false);
  const model = d.book ?? proposed(d);
  const change = (spreads: Spread[], approved = false) =>
    edit({ ...d, book: { version: 1, spreads, approved } });
  const patch = (i: number, delta: Partial<Spread>) =>
    change(model.spreads.map((p, n) => (i === n ? { ...p, ...delta } : p)));
  const move = (i: number, j: number) => {
    const all = [...model.spreads];
    all.splice(j, 0, ...all.splice(i, 1));
    change(all);
  };
  return (
    <details
      className="sheet bookEdit"
      onToggle={(e) => read(e.currentTarget.open)}
    >
      <summary>
        {previewOnly ? t("Preview your memory book") : t("Your memory book")}
      </summary>
      {reading && (
        <div className="stack">
          <Reader data={projectBook(d, output, vtt)} />
          {!previewOnly && (
            <>
              <small>
                {t(
                  "Choose up to six spreads. The film stays as you edited it. Watch the full cut in final review.",
                )}
              </small>
              {model.spreads.map((p, i) => {
                const scene = d.scenes.find((s) => s.id === p.scene);
                return (
                  <details key={i}>
                    <summary>
                      {i + 1} ·{" "}
                      {p.title || scene?.line || t(scene?.chapter || "")}{" "}
                      {p.hidden ? t("(hidden)") : ""}
                    </summary>
                    <div className="stack">
                      <label>
                        {t("Source scene")}
                        <select
                          value={p.scene}
                          onChange={(e) => {
                            const s = d.scenes.find(
                              (s) => s.id === e.target.value,
                            )!;
                            patch(i, {
                              scene: s.id,
                              note: s.line,
                              mode:
                                p.mode === "pair" && !s.pair ? "note" : p.mode,
                            });
                          }}
                        >
                          {d.scenes.map((s, n) => (
                            <option key={s.id} value={s.id}>
                              {n + 1} · {s.line || s.date || t(s.chapter)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {t("Page style")}
                        <select
                          value={p.mode}
                          onChange={(e) =>
                            patch(i, { mode: e.target.value as Spread["mode"] })
                          }
                        >
                          <option value="film">{t("Film & dedication")}</option>
                          <option value="note">{t("Photo & note")}</option>
                          {scene?.pair && (
                            <option value="pair">{t("Then and now")}</option>
                          )}
                          <option value="letter">{t("Closing letter")}</option>
                        </select>
                      </label>
                      <label>
                        {t("Title")}
                        <input
                          maxLength={80}
                          value={p.title}
                          onChange={(e) => patch(i, { title: e.target.value })}
                        />
                      </label>
                      <label>
                        {t("Personal note")}
                        <textarea
                          maxLength={900}
                          value={p.note}
                          onChange={(e) => patch(i, { note: e.target.value })}
                        />
                      </label>
                      <label>
                        {t("Handwritten caption")}
                        <input
                          maxLength={160}
                          value={p.caption || ""}
                          onChange={(e) =>
                            patch(i, { caption: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        {t("Location")}
                        <input
                          maxLength={100}
                          value={p.place ?? scene?.place ?? ""}
                          onChange={(e) => patch(i, { place: e.target.value })}
                        />
                      </label>
                      <label>
                        {t("Hidden note")}
                        <textarea
                          maxLength={900}
                          value={p.back || ""}
                          onChange={(e) => patch(i, { back: e.target.value })}
                        />
                      </label>
                      <label>
                        {t("Signature")}
                        <input
                          maxLength={80}
                          value={p.signature}
                          onChange={(e) =>
                            patch(i, { signature: e.target.value })
                          }
                        />
                      </label>
                      <div className="row">
                        <button
                          className="plain"
                          disabled={!i}
                          onClick={() => move(i, i - 1)}
                        >
                          {t("Move earlier")}
                        </button>
                        <button
                          className="plain"
                          disabled={i === model.spreads.length - 1}
                          onClick={() => move(i, i + 1)}
                        >
                          {t("Move later")}
                        </button>
                        <button
                          className="plain"
                          disabled={
                            !p.hidden &&
                            model.spreads.filter((x) => !x.hidden).length === 1
                          }
                          onClick={() => patch(i, { hidden: !p.hidden })}
                        >
                          {p.hidden ? t("Show spread") : t("Hide spread")}
                        </button>
                      </div>
                    </div>
                  </details>
                );
              })}
              {model.spreads.length < 6 && (
                <button
                  className="plain"
                  onClick={() =>
                    change([
                      ...model.spreads,
                      {
                        ...model.spreads[0],
                        title: "",
                        signature: "",
                        mode: "note",
                        hidden: false,
                      },
                    ])
                  }
                >
                  {t("Add spread")}
                </button>
              )}
              <button
                className="plain"
                onClick={() => edit({ ...d, book: undefined })}
              >
                {t("Rebuild from film")}
              </button>
              <button
                className="btn small"
                disabled={model.approved || d.scenes.some((s) => !s.approved)}
                onClick={() => change(model.spreads, true)}
              >
                {model.approved ? t("Book approved") : t("Approve memory book")}
              </button>
            </>
          )}
        </div>
      )}
    </details>
  );
}
