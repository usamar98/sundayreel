import { z } from "zod";
import type { Draft, Scene } from "./timeline";

const spread = z.object({
  scene: z.string().uuid(),
  title: z.string().trim().max(80),
  note: z.string().trim().max(900),
  caption: z.string().trim().max(160).optional(),
  back: z.string().trim().max(900).optional(),
  place: z.string().trim().max(100).optional(),
  signature: z.string().trim().max(80),
  hidden: z.boolean(),
  mode: z.enum(["film", "note", "pair", "letter"]),
});
export const bookSchema = z.object({
  version: z.literal(1),
  spreads: z.array(spread).min(1).max(6),
  approved: z.boolean(),
});
export type MemoryBook = z.infer<typeof bookSchema>;
export type PageData = {
  caption?: string;
  back?: string;
  label?: string;
  emphasis?: string;
  alt?: string;
  title: string;
  note: string;
  signature: string;
  date?: string;
  mode: "film" | "note" | "pair" | "letter";
  photo: string;
  pair?: string;
  film?: string;
  captions?: string;
  voice?: string;
  clip?: string;
  x?: number;
  y?: number;
  zoom?: number;
  rotation?: number;
  color?: boolean;
  start?: number;
  end?: number;
  listenStart?: number;
  listenEnd?: number;
};
export type ReaderData = {
  version: 1;
  cover?: PageData;
  pages: PageData[];
  timeline?: boolean;
  showCaptions?: boolean;
  download: boolean;
  lang: "en" | "de";
  controls?: "en" | "de";
};
export function proposed(d: Draft): MemoryBook {
  const first = d.scenes[0],
    last = d.scenes.at(-1);
  const middle = d.scenes.slice(1, -1);
  const picks: Scene[] = [];
  const take = (s?: Scene) => {
    if (s && !picks.includes(s) && picks.length < 4) picks.push(s);
  };
  take(middle[0]);
  take(middle.find((s) => s.date));
  take(middle.find((s) => s.pair));
  take(middle.find((s) => s.voice));
  middle.forEach(take);
  picks.sort((a, b) => d.scenes.indexOf(a) - d.scenes.indexOf(b));
  const list = first
    ? [first, ...picks, ...(last && last !== first ? [last] : [])]
    : [];
  return {
    version: 1,
    approved: false,
    spreads: list.map((s, i) => ({
      scene: s.id,
      title: i === 0 ? d.name : s.milestone || "",
      note: s.line,
      signature: "",
      hidden: false,
      mode: !i ? "film" : s === last ? "letter" : s.pair ? "pair" : "note",
    })),
  };
}
export function validBook(d: Draft) {
  const b = d.book;
  if (!b) return true;
  return (
    b.spreads.some((s) => !s.hidden) &&
    b.spreads.every((page) =>
      d.scenes.some(
        (s) => s.id === page.scene && (page.mode !== "pair" || s.pair),
      ),
    )
  );
}
// Compute the recipient projection only from an approved job snapshot. No asset IDs from reader edits.
export function projectBook(
  d: Draft,
  output?: string,
  vtt?: string,
  download = false,
  timeline = true,
): ReaderData {
  const model = d.book ?? proposed(d);
  let t = 0;
  const cuts = d.scenes.map((s, i) => {
    const start = t;
    t += !i ? 15 : Math.max(s.hold, s.muted ? 0 : Math.ceil(s.audioLength));
    return { ...s, start, end: t };
  });
  const coverPage = model.spreads.find((page) => !page.hidden);
  const coverScene = cuts.find((s) => s.id === coverPage?.scene);
  return {
    version: 1,
    cover:
      coverScene && coverPage
        ? {
            photo: coverScene.photo,
            title: d.name,
            note: coverPage.note,
            mode: "letter",
            signature: coverPage.signature,
          }
        : undefined,
    timeline,
    showCaptions: d.captions === "file",
    lang: d.language === "de" ? "de" : "en",
    download,
    pages: model.spreads.flatMap((page) => {
      const s = cuts.find((s) => s.id === page.scene);
      if (!s || page.hidden) return [];
      const whole = ["film", "letter"].includes(page.mode);
      return [
        {
          title: page.title,
          note: page.note,
          signature: page.signature,
          mode: page.mode,
          date: [s.date, page.place ?? s.place].filter(Boolean).join(" · "),
          photo: s.photo,
          caption: page.caption,
          back: page.back,
          clip: s.clip,
          pair: page.mode === "pair" ? s.pair : undefined,
          x: s.x,
          y: s.y,
          zoom: s.zoom,
          rotation: s.rotation,
          color: s.color,
          film: output,
          captions: vtt,
          start: whole ? undefined : s.start,
          end: whole ? undefined : s.end,
          // Use the mixed scene audio for listening. A raw recording can contain unapproved material before/after a trim.
          voice: !s.muted && s.voice ? output : undefined,
          listenStart: s.start,
          listenEnd: s.end,
        },
      ];
    }),
  };
}
export function bookPhotos(data: ReaderData) {
  return new Set(
    data.pages.flatMap((p) => [p.photo, p.pair, p.clip]).filter(Boolean),
  );
}
