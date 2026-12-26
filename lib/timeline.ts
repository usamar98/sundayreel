import { bookSchema, validBook } from "./book";
import { z } from "zod";
import {
  activeTerms,
  editionLocked,
  offers,
  enabled,
  availableMarkets,
  limits,
  occasions,
  type Tier,
  type Terms,
} from "./catalog";
import type { Order } from "./model";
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
  clip: id.optional(),
  voice: id.optional(),
  muted: z.boolean(),
  trim: z.number().min(0).max(60),
  audioLength: z.number().min(0).max(60),
  source: id,
  line: words,
  locked: z.boolean(),
  approved: z.boolean(),
  hold: z.number().int().min(1).max(60),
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
  milestone: z.string().max(80).optional(),
  place: z.string().max(100).optional(),
  chapter: z.enum(["Opening", "Memories", "Dedication"]),
});
export const draftSchema = z.object({
  language: z.enum(["en", "de"]).optional(),
  narration: z.enum(["female", "male", "off"]).optional(),
  book: bookSchema.optional(),
  template: z
    .string()
    .regex(/^[a-z-]{1,64}$/)
    .optional(),
  openingText: words.optional(),
  openingVoice: id.optional(),
  name: z.string().trim().max(48),
  occasion: z.enum(
    Object.keys(occasions) as [
      keyof typeof occasions,
      ...(keyof typeof occasions)[],
    ],
  ),
  tier: z.enum(["short", "family", "extended"]),
  market: z.enum(["US", "CA", "DE", "AT"]).optional(),
  tone: z.enum([
    "Warm",
    "Funny",
    "Understated",
    "Emotional",
    "Nostalgic",
    "Romantic",
    "Heartfelt",
    "Celebratory",
  ]),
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
  kind: "photo" | "audio" | "narrator" | "video";
  actor?: string;
  seconds: number;
  format: string;
  original?: string;
  guest?: boolean;
  hasAudio?: boolean;
  readingKey?: string;
  animation?: { photo: string; approved: boolean };
  restoration?: { base: string; hash: string; approved: boolean };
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
// The kept opening stays at 15 seconds. Allow short cuts only when needed
// to fit the remaining photo allowance in a shorter edition.
export function minimumHold(terms: Terms) {
  const available = (terms.to - limits.opening) / (terms.max - 1);
  return Math.max(1, Math.min(3, Math.floor(available)));
}

export function append(
  d: Draft,
  photo: string,
  text = "",
  audio?: Asset,
  paper?: string,
): Draft {
  const first = !d.scenes.length;
  const terms = offers[d.tier];
  const source = { id: uid(), text, photo, voice: audio?.id, paper };
  const scene: Scene = {
    id: uid(),
    source: source.id,
    line: text,
    photo,
    locked: false,
    approved: false,
    hold: first
      ? limits.opening
      : Math.round((terms.to - limits.opening) / (terms.min - 1)),
    voice: audio?.id,
    muted: false,
    trim: 0,
    audioLength: Math.min(first ? limits.opening : limits.maxAudio, audio?.seconds || 0),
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
    openingVoice: undefined,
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
      i === 0 ? limits.opening : Math.max(s.hold, s.muted ? 0 : Math.ceil(s.audioLength));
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
export function requirements(
  d: Draft,
  tiers: Tier[] = enabled,
  o: Terms = offers[d.tier],
) {
  const { photos, notes, seconds } = details(d);
  const issues: string[] = [];
  if (o.book && d.book && (!d.book.approved || !validBook(d)))
    issues.push("Review and approve the memory book.");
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
    issues.push(
      `Adjust the pace to ${o.from === o.to ? o.to : o.from + "–" + o.to} seconds.`,
    );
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
type PricedDraft = {
  draft: Draft;
  assets: Asset[];
  orders: Pick<Order, "status" | "terms" | "tier" | "market">[];
};
export function selectionAllowed(p: PricedDraft, d: Draft, hasFunding = false) {
  const prior = p.orders.find(editionLocked);
  const market = d.market ?? "US";
  if (prior) return d.tier === prior.tier && market === (prior.market ?? "US");
  if (
    hasFunding &&
    (p.draft.tier !== d.tier || (p.draft.market ?? "US") !== market)
  )
    return false;
  return enabled.includes(d.tier) && availableMarkets(d.tier).includes(market);
}
export function projectRequirements(p: PricedDraft, d: Draft = p.draft) {
  const terms = activeTerms({ draft: d, orders: p.orders });
  const issues = requirements(d, selectionAllowed(p, d) ? [d.tier] : [], terms);
  const photos = new Set(d.scenes.flatMap((s) => [s.photo, s.pair]));
  const restored = p.assets.filter((a) => a.restoration && photos.has(a.id));
  if (
    new Set(restored.map((a) => a.restoration!.base)).size > terms.restorations
  )
    issues.push(
      "Restore some originals or choose an edition with more restorations.",
    );
  return issues;
}

// A user-triggered pacing suggestion can never change a locked scene,
// shorten an audible recording or move the opening.
export function fitPace(d: Draft, terms: Terms) {
  const total = details(d).seconds;
  const goal = Math.min(terms.to, Math.max(terms.from, total));
  if (goal === total) return;
  const scenes = d.scenes.map((s) => ({ ...s }));
  const eligible = scenes.slice(1).filter((s) => !s.locked);
  const minimum = minimumHold(terms);
  let left = goal - total;
  for (const s of eligible)
    s.hold = Math.max(s.hold, s.muted ? 0 : Math.ceil(s.audioLength));
  while (left) {
    const start = left;
    for (const s of eligible) {
      if (!left) break;
      if (
        left > 0
          ? s.hold === 60
          : s.hold <= Math.max(minimum, s.muted ? 0 : Math.ceil(s.audioLength))
      )
        continue;
      s.hold += Math.sign(left);
      left -= Math.sign(left);
    }
    if (start === left) return;
  }
  return {
    ...d,
    scenes: scenes.map((s, i) =>
      s.hold === d.scenes[i].hold ? s : { ...s, approved: false },
    ),
  };
}
export function validate(
  d: Draft,
  assets: Asset[],
  previous?: Draft,
  unlock?: string,
  available: Tier[] = enabled,
) {
  const valid = (v?: string) =>
    assets.find(
      (a) =>
        a.id === v && !a.guest && (!a.restoration || a.restoration.approved),
    );
  if (
    !validBook(d) ||
    (d.openingVoice &&
      (d.scenes.length > 0 || valid(d.openingVoice)?.kind !== "audio")) ||
    !available.includes(d.tier) ||
    new Set(d.scenes.map((s) => s.id)).size !== d.scenes.length ||
    new Set(d.sources.map((s) => s.id)).size !== d.sources.length
  )
    return false;
  for (const m of d.sources)
    if (
      valid(m.photo)?.kind !== "photo" ||
      (m.paper && valid(m.paper)?.kind !== "photo") ||
      (m.voice && !["audio", "narrator"].includes(valid(m.voice)?.kind ?? ""))
    )
      return false;
  for (const [i, s] of d.scenes.entries()) {
    const src = d.sources.find((m) => m.id === s.source);
    if (
      !src ||
      !valid(s.photo) ||
      valid(s.photo)?.kind !== "photo" ||
      src.photo !== s.photo ||
      (s.clip && valid(s.clip)?.kind !== "video") ||
      (s.clip &&
        valid(s.clip)?.animation &&
        (!valid(s.clip)?.animation?.approved ||
          valid(s.clip)?.animation?.photo !== s.photo)) ||
      (s.pair && valid(s.pair)?.kind !== "photo")
    )
      return false;
    if (
      s.voice &&
      (!valid(s.voice) ||
        !["audio", "narrator"].includes(valid(s.voice)?.kind ?? "") ||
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
        Object.keys({ ...old, ...curr }).some(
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
  const quotes = source.text.match(/[“"„][^”"“]+[”“"]/g) || [];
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
