import { z } from "zod";
import { offers, enabled, limits, occasions, type Tier } from "./catalog";
const id = z.string().regex(/^[\w-]{1,80}$/);
const words = z
  .string()
  .trim()
  .max(160)
  .refine((x) => !/[\x00-\x08\x0b-\x1f]/.test(x));
export const sceneSchema = z.object({
  id,
  photo: id,
  pair: id.optional(),
  voice: id.optional(),
  muted: z.boolean(),
  trim: z.number().min(0).max(60),
  audioLength: z.number().min(0).max(60),
  source: id,
  line: words,
  locked: z.boolean(),
  approved: z.boolean(),
  hold: z.number().int().min(3).max(60),
  zoom: z.number().min(1).max(3),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  rotation: z.union([
    z.literal(0),
    z.literal(90),
    z.literal(180),
    z.literal(270),
  ]),
  color: z.boolean(),
  date: z.string().max(20),
  chapter: z.enum(["Opening", "Memories", "Dedication"]),
});
export const draftSchema = z.object({
  name: z.string().trim().max(48),
  occasion: z.enum(
    Object.keys(occasions) as [
      keyof typeof occasions,
      ...(keyof typeof occasions)[],
    ],
  ),
  tier: z.enum(["short", "family", "extended"]),
  tone: z.enum(["Warm", "Funny", "Understated"]),
  sources: z
    .array(
      z.object({
        id,
        text: words,
        photo: id,
        voice: id.optional(),
        paper: id.optional(),
      }),
    )
    .max(200),
  scenes: z.array(sceneSchema).max(50),
  music: z.boolean(),
  captions: z.enum(["burn", "file"]),
  deadline: z.string().max(35),
  zone: z.string().max(80),
  datesReviewed: z.boolean(),
  days: z.union([z.literal(30), z.literal(90)]),
  group: z.boolean(),
  plan: z.string().max(120),
});
export type Draft = z.infer<typeof draftSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Source = Draft["sources"][number];
export type Asset = {
  id: string;
  kind: "photo" | "audio" | "narrator";
  seconds: number;
  format: string;
  original?: string;
  guest?: boolean;
};
export const uid = () => crypto.randomUUID() as string;
export function empty(): Draft {
  return {
    name: "",
    occasion: "sixty",
    tier: "family",
    tone: "Warm",
    sources: [],
    scenes: [],
    music: true,
    captions: "burn",
    deadline: "",
    zone: "",
    datesReviewed: false,
    days: 90,
    group: false,
    plan: "",
  };
}
export function append(
  d: Draft,
  photo: string,
  text = "",
  audio?: Asset,
  paper?: string,
): Draft {
  const first = !d.scenes.length;
  const source = { id: uid(), text, photo, voice: audio?.id, paper };
  const scene: Scene = {
    id: uid(),
    source: source.id,
    line: text,
    photo,
    locked: false,
    approved: false,
    hold: first ? 15 : d.tier === "short" ? 6 : 11,
    voice: audio?.id,
    muted: false,
    trim: 0,
    audioLength: Math.min(first ? 15 : 60, audio?.seconds || 0),
    zoom: 1,
    x: 50,
    y: 50,
    rotation: 0,
    color: false,
    date: "",
    chapter: first ? "Opening" : "Memories",
  };
  return {
    ...d,
    sources: [...d.sources, source],
    scenes: [...d.scenes, scene],
    datesReviewed: false,
  };
}
export function timeline(d: Draft) {
  let cursor = 0;
  return d.scenes.map((s, i) => {
    const start = cursor;
    const length =
      i === 0 ? 15 : Math.max(s.hold, s.muted ? 0 : Math.ceil(s.audioLength));
    cursor += length;
    return { ...s, start, end: cursor, length };
  });
}
export function estimate(
  photos: number,
  opening: number,
  ending: number,
  over: number[],
  separate: number[],
  hold = 6,
) {
  const count = Math.max(0, photos - (opening ? 1 : 0) - (ending ? 1 : 0));
  return (
    (photos ? opening : 0) +
    (photos > (opening ? 1 : 0) ? ending : 0) +
    Array.from({ length: count }, (_, i) =>
      Math.max(hold, Math.ceil(over[i] || 0)),
    ).reduce((a, b) => a + b, 0) +
    separate.reduce((a, b) => a + Math.ceil(b), 0)
  );
}
export function conflict(d: Draft) {
  const versions = d.scenes.map((s) => s.line + " " + s.date);
  return new Set(versions.flatMap((v) => v.match(/\b(?:19|20)\d\d\b/g) || []))
    .size > 1
    ? versions
    : [];
}
export const details = (d: Draft) => ({
  photos: new Set(
    d.scenes.flatMap((s) => (s.pair ? [s.photo, s.pair] : [s.photo])),
  ).size,
  notes: d.scenes.filter((s) => s.voice && !s.muted).length,
  seconds: timeline(d).at(-1)?.end || 0,
});
export function requirements(d: Draft, tiers: Tier[] = enabled) {
  const o = offers[d.tier],
    { photos, notes, seconds } = details(d);
  const issues: string[] = [];
  if (!tiers.includes(d.tier)) issues.push("Choose an available edition.");
  if (!d.name || !d.scenes[0]?.line)
    issues.push("Add a name and a detail to your opening.");
  if (photos < o.min || photos > o.max)
    issues.push(
      `Choose ${o.min}–${o.max} distinct photos (${photos} selected).`,
    );
  if (
    d.scenes.some((s) => s.voice && !s.muted && (!s.line || s.line === d.name))
  )
    issues.push("Check the transcript for every spoken scene or mute it.");
  if (notes > o.notes) issues.push(`Use up to ${o.notes} voice notes.`);
  if (seconds < o.from || seconds > o.to)
    issues.push(`Adjust the pace to ${o.from}–${o.to} seconds.`);
  if (!d.scenes.at(-1)?.line || d.scenes.at(-1)?.chapter !== "Dedication")
    issues.push("Add a closing message to the last scene.");
  if (!d.scenes.slice(1, -1).some((s) => s.line))
    issues.push("Write a middle memory to explain the opening.");
  if (d.scenes.some((s) => !s.approved))
    issues.push("Approve each scene after reviewing it.");
  if (conflict(d).length && !d.datesReviewed)
    issues.push("Check the different years before you finish.");
  return issues;
}
export function validate(
  d: Draft,
  assets: Asset[],
  previous?: Draft,
  unlock?: string,
) {
  const valid = (v?: string) => assets.find((a) => a.id === v && !a.guest);
  if (
    !enabled.includes(d.tier) ||
    new Set(d.scenes.map((s) => s.id)).size !== d.scenes.length ||
    new Set(d.sources.map((s) => s.id)).size !== d.sources.length
  )
    return false;
  for (const m of d.sources)
    if (
      valid(m.photo)?.kind !== "photo" ||
      (m.paper && valid(m.paper)?.kind !== "photo") ||
      (m.voice && !valid(m.voice))
    )
      return false;
  for (const [i, s] of d.scenes.entries()) {
    const src = d.sources.find((m) => m.id === s.source);
    if (
      !src ||
      !valid(s.photo) ||
      valid(s.photo)?.kind !== "photo" ||
      src.photo !== s.photo ||
      (s.pair && valid(s.pair)?.kind !== "photo")
    )
      return false;
    if (
      s.voice &&
      (!valid(s.voice) ||
        valid(s.voice)?.kind === "photo" ||
        s.trim + s.audioLength > (valid(s.voice)?.seconds || 0) + 0.01 ||
        s.audioLength < 0.1 ||
        (!i && s.audioLength > limits.opening))
    )
      return false;
  }
  for (const old of previous?.scenes || []) {
    const curr = d.scenes.find((s) => s.id === old.id);
    if (
      old.locked &&
      old.id !== unlock &&
      (!curr ||
        Object.keys(old).some(
          (key) =>
            key !== "approved" &&
            old[key as keyof Scene] !== curr[key as keyof Scene],
        ))
    )
      return false;
  }
  return true;
}
export function safeSuggestion(
  source: Source,
  candidate: { source: string; line: string },
) {
  const quotes = source.text.match(/[“"][^”"]+[”"]/g) || [];
  return candidate.source === source.id &&
    candidate.line.trim() &&
    source.text.includes(candidate.line) &&
    quotes.every((q) => candidate.line.includes(q))
    ? candidate.line
    : source.text;
}
export function vtt(d: Draft, cuts = timeline(d)) {
  const time = (n: number) =>
    "00:" +
    [Math.floor(n / 60), n % 60]
      .map((v) => String(v).padStart(2, "0"))
      .join(":") +
    ".000";
  return (
    "WEBVTT\n\n" +
    cuts
      .filter((s) => s.line)
      .map(
        (s) =>
          time(s.start) +
          " --> " +
          time(s.end) +
          "\n" +
          s.line
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replace(/\s+/g, " ") +
          "\n",
      )
      .join("\n")
  );
}
