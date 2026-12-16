"use client";
import { useState } from "react";
import { activeTerms } from "@/lib/catalog";
import { api, media } from "@/lib/client";
import { uid, type Draft, type Scene } from "@/lib/timeline";
import { useLocale } from "../locale";
import type { Tools } from "./board";

type Props = Omit<Tools, "edit"> & {
  scene: Scene;
  change: (patch: Partial<Scene>, more?: Partial<Draft>) => void;
};
export function Restoration({
  p,
  d,
  scene,
  flush,
  refresh,
  run,
  change,
}: Props) {
  const { t } = useLocale();
  const allowance = activeTerms({ draft: d, orders: p.orders }).restorations;
  const original =
    p.assets.find((a) => a.id === scene.photo)?.restoration?.base ??
    scene.photo;
  const versions = p.assets.filter((a) => a.restoration?.base === original);
  const [preview, show] = useState(versions.at(-1)?.id || "");
  const [fx, adjust] = useState({
    auto: true,
    exposure: 0,
    contrast: 0,
    sharpen: true,
    dust: false,
    upscale: false,
    colorize: false,
    crop: "original",
  });
  const [permission, permit] = useState(false);
  const used = new Set(
    p.assets.flatMap((a) =>
      a.restoration?.approved ? [a.restoration.base] : [],
    ),
  );
  const active = versions.find((a) => a.id === preview);
  const remaining = Math.max(0, allowance - used.size);
  function replace(id: string) {
    const current = d.sources.find((s) => s.id === scene.source)!;
    const next = { ...current, id: uid(), photo: id };
    change(
      { photo: id, source: next.id, color: false },
      { sources: [...d.sources, next] },
    );
    show(id === original ? "" : id);
  }
  if (!allowance && scene.photo === original) return null;
  return (
    <details>
      <summary>{t("Restore an old photo", "Altes Foto restaurieren")}</summary>
      <div className="stack">
        <small>
          {t(
            "Your original stays unchanged. Approval uses one restoration per photograph.",
            "Dein Original bleibt erhalten. Pro freigegebenem Foto wird eine Restaurierung angerechnet.",
          )}{" "}
          {remaining} {t("remaining.", "übrig.")}
        </small>
        {scene.photo !== original && (
          <button
            type="button"
            className="plain"
            onClick={() => replace(original)}
          >
            {t("Restore original", "Original wiederherstellen")}
          </button>
        )}
        {(remaining > 0 || used.has(original)) && versions.length < 3 && (
          <>
            {(
              [
                [
                  "auto",
                  t("Balance color and light", "Farbe und Licht ausgleichen"),
                ],
                ["sharpen", t("Sharpen edges", "Konturen schärfen")],
                [
                  "dust",
                  t(
                    "Reduce dust and tiny scratches",
                    "Staub und feine Kratzer mindern",
                  ),
                ],
                ["upscale", t("Enlarge up to 2×", "Bis zu 2× vergrößern")],
                [
                  "colorize",
                  t(
                    "Colorize a black-and-white photo",
                    "Schwarz-Weiß-Foto einfärben",
                  ),
                ],
              ] as const
            ).map(([key, label]) => (
              <label className="check" key={key}>
                <input
                  type="checkbox"
                  checked={fx[key]}
                  disabled={key === "colorize" && !p.colorization}
                  onChange={(e) => {
                    adjust({ ...fx, [key]: e.target.checked });
                    if (key === "colorize") permit(false);
                  }}
                />
                {label}
              </label>
            ))}
            {!p.colorization && (
              <small>
                {t(
                  "External colorization is unavailable. All other adjustments stay in the private studio.",
                  "Externes Einfärben ist nicht verfügbar. Alle anderen Anpassungen bleiben im privaten Studio.",
                )}
              </small>
            )}
            {fx.colorize && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={permission}
                  onChange={(e) => permit(e.target.checked)}
                />
                {t(
                  "I consent to sending this photograph to the external colorization provider. Colors are estimates.",
                  "Ich bin einverstanden, dass dieses Foto zum Einfärben an den externen Dienst gesendet wird. Die Farben sind Schätzungen.",
                )}
              </label>
            )}
            {(
              [
                ["exposure", t("Brightness", "Helligkeit")],
                ["contrast", t("Contrast", "Kontrast")],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label} · {fx[key]}%
                <input
                  type="range"
                  min={-25}
                  max={25}
                  value={fx[key]}
                  onChange={(e) =>
                    adjust({ ...fx, [key]: Number(e.target.value) })
                  }
                />
              </label>
            ))}
            <label>
              {t("Photo shape", "Bildformat")}
              <select
                value={fx.crop}
                onChange={(e) => adjust({ ...fx, crop: e.target.value })}
              >
                <option value="original">
                  {t("Original proportions", "Originalformat")}
                </option>
                <option value="portrait">
                  {t("Portrait", "Hochformat")} · 4∶5
                </option>
                <option value="landscape">
                  {t("Landscape", "Querformat")} · 16∶9
                </option>
              </select>
            </label>
            <small>
              {t(
                "Use the crop controls to position the subject. Check faces and small details before approving.",
                "Lege den Bildausschnitt mit den Fokusreglern fest. Prüfe Gesichter und kleine Details vor der Freigabe.",
              )}
            </small>
            <button
              type="button"
              className="plain"
              disabled={fx.colorize && !permission}
              onClick={() =>
                run(async () => {
                  await flush();
                  const { id } = await api<{ id: string }>("restore", {
                    id: original,
                    effects: { ...fx, x: scene.x, y: scene.y },
                    permission,
                  });
                  await refresh();
                  show(id);
                })
              }
            >
              {t("Preview restoration", "Restaurierung ansehen")} ·{" "}
              {versions.length}/3
            </button>
          </>
        )}
        {!!allowance && versions.length > 0 && (
          <>
            <label>
              {t("Compare with original", "Mit Original vergleichen")}
              <select value={preview} onChange={(e) => show(e.target.value)}>
                <option value="">
                  {t("Choose a preview", "Vorschau wählen")}
                </option>
                {versions.map((a, i) => (
                  <option value={a.id} key={a.id}>
                    {t("Preview", "Vorschau")} {i + 1}
                    {a.restoration?.approved ? " ✓" : ""}
                  </option>
                ))}
              </select>
            </label>
            {active && (
              <>
                <figure>
                  <figcaption>{t("Original", "Original")}</figcaption>
                  <img
                    alt={t("Original photo", "Originalfoto")}
                    src={media(original)}
                  />
                </figure>
                <figure>
                  <figcaption>{t("Restored", "Restauriert")}</figcaption>
                  <img
                    alt={t("Restoration preview", "Restaurierungsvorschau")}
                    src={media(active.id)}
                  />
                </figure>
                <button
                  className="btn small"
                  type="button"
                  disabled={active.id === scene.photo}
                  onClick={() =>
                    run(async () => {
                      await flush();
                      if (!active.restoration?.approved) {
                        await api("restore", { id: active.id, approve: true });
                        await refresh();
                      }
                      replace(active.id);
                      await flush();
                    })
                  }
                >
                  {active.id === scene.photo
                    ? t("In use", "In Verwendung")
                    : t(
                        "Approve and use this photo",
                        "Freigeben und Foto verwenden",
                      )}
                </button>
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}
