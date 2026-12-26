import { z } from "zod";
import { offers } from "./catalog";
import { safeSuggestion, details, minimumHold, type Draft } from "./timeline";
export const cutSchema = z.object({
  scenes: z.array(
    z.object({
      scene: z.string(),
      source: z.string(),
      line: z.string(),
      hold: z.number(),
    }),
  ),
});
export function storyInput(d: Draft) {
  return d.scenes
    .slice(1)
    .filter((s) => !s.locked && s.line)
    .map((s) => ({
      scene: s.id,
      source: s.source,
      memory: s.line,
      chapter: s.chapter,
      hold: s.hold,
    }));
}
export function checkedCut(d: Draft, cut: z.infer<typeof cutSchema>, o = offers[d.tier]) {
  const editable = storyInput(d);
  const fallback = () => ({
    scenes: d.scenes.map((s) => ({ ...s })),
    changed: 0,
  });
  if (
    !editable.length ||
    cut.scenes.length !== editable.length ||
    new Set(cut.scenes.map((s) => s.scene)).size !== editable.length
  )
    return fallback();
  for (const s of cut.scenes) {
    const source = editable.find(
      (t) => t.scene === s.scene && t.source === s.source,
    );
    if (
      !source ||
      !s.line ||
      !Number.isInteger(s.hold) ||
      s.hold < minimumHold(o) ||
      s.hold > 25
    )
      return fallback();
    if (
      safeSuggestion(
        { id: source.source, text: source.memory, photo: "" },
        s,
      ) !== s.line
    )
      return fallback();
  }
  const adjusted = d.scenes.map((s) => {
    const choice = cut.scenes.find((t) => t.scene === s.id);
    // A recording owns its timing. Include its original hold when checking
    // the exact duration of a proposed cut.
    return choice && !(s.voice && !s.muted)
      ? { ...s, line: choice.line, hold: choice.hold }
      : s;
  });
  const total = details({ ...d, scenes: adjusted }).seconds;
  const scenes = adjusted.map((s, i) => {
    const prev = d.scenes[i];
    if (total < o.from || total > o.to || (s.voice && !s.muted))
      s = { ...s, hold: prev.hold };
    if (s.voice && !s.muted) s = { ...s, line: prev.line };
    return prev.line !== s.line || prev.hold !== s.hold
      ? { ...s, approved: false }
      : prev;
  });
  return { scenes, changed: scenes.filter((s, i) => s !== d.scenes[i]).length };
}
