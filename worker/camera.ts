import {footage} from "./footage";
import sharp from "sharp";
import {
  createCanvas,
  loadImage,
  type SKRSContext2D as Context,
  type Image,
} from "@napi-rs/canvas";
import type { Draft, Scene } from "../lib/timeline";

export type Shot = Scene & { start: number; end: number; length: number };
export type Draw = (ctx: Context, time: number) => void;
export type Camera = (
  photo: Image,
  index: number,
  shot: Shot,
  w: number,
  h: number,
) => Promise<Draw>;
export const ease = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const glide = (t: number) => 0.32 * t + 0.68 * ease(t);
export const fps = 24;

async function developed(file: string, s: Scene, w: number, h: number) {
  let image = sharp(file).rotate(s.rotation);
  if (s.color)
    image = image.modulate({ saturation: 1.2, brightness: 1.07 }).normalise();
  const { width, height } = await image.metadata();
  const portrait = s.rotation % 180 !== 0;
  const a = portrait ? height : width,
    b = portrait ? width : height;
  const fit = s.zoom === 1 && Math.abs(a / b / (w / h) - 1) > 0.02;
  const scale = Math.min(
    1,
    (fit ? Math.min(w / a, h / b) : Math.max(w / a, h / b)) * s.zoom * 1.18,
    Math.sqrt((w * h * 4) / (a * b)),
  );
  return loadImage(
    await image
      .resize(
        Math.max(1, Math.round(a * scale)),
        Math.max(1, Math.round(b * scale)),
        { fit: "fill" },
      )
      .png()
      .toBuffer(),
  );
}

// Animate an optical move towards the chosen focal point. When the buyer
// keeps the entire photo, move the backing independently and keep every edge.
async function rostrum(
  img: Image,
  index: number,
  s: Shot,
  w: number,
  h: number,
  tone: Draft["tone"],
): Promise<Draw> {
  const a = img.width,
    b = img.height,
    fit = s.zoom === 1 && Math.abs(a / b / (w / h) - 1) > 0.02;
  const move =
    (tone === "Understated" ? 0.72 : tone === "Funny" ? 1.15 : 1) *
    Math.min(0.15, 0.045 + 0.009 * s.length);
  const reverse = index % 3 === 1 && s.chapter !== "Dedication";
  const sign = index % 2 ? 1 : -1;
  const fx = s.x / 100,
    fy = s.y / 100;
  let backing: Image | undefined;
  if (fit) {
    const buffer = createCanvas(a, b);
    buffer.getContext("2d").drawImage(img, 0, 0);
    backing = await loadImage(
      await sharp(buffer.toBuffer("image/png"))
        .resize(Math.ceil(w * 0.38), Math.ceil(h * 0.38))
        .blur(Math.max(5, w * 0.009))
        .modulate({ brightness: 0.41, saturation: 0.68 })
        .png()
        .toBuffer(),
    );
  }
  return (ctx, time) => {
    const u = Math.max(
      0,
      Math.min(1, (time - s.start + 0.65) / (s.length + 1.3)),
    );
    const beat = glide(reverse ? 1 - u : u);
    if (backing) {
      const bleed = 1.08 + (1 - beat) * move;
      ctx.drawImage(
        backing,
        -w * (bleed - 1) * (0.5 + sign * (u - 0.5) * 0.7),
        -h * (bleed - 1) * 0.5,
        w * bleed,
        h * bleed,
      );
      const scale = Math.min(w / a, h / b) * (1 - (1 - beat) * move * 0.5);
      const sw = a * scale,
        sh = b * scale;
      const x = (w - sw) * (0.5 + sign * (beat - 0.5) * 0.113),
        y = (h - sh) * 0.5;
      ctx.drawImage(img, x, y, sw, sh);
    } else {
      const scale = Math.max(w / a, h / b) * s.zoom;
      const baseW = a * scale,
        baseH = b * scale;
      const k = move * beat;
      // Never search for or move a face. Limit the arc to the new overscan.
      ctx.drawImage(
        img,
        (w - baseW) * fx -
          baseW * k * (0.74 * fx + 0.13 + sign * (u - 0.5) * 0.24),
        (h - baseH) * fy - baseH * k * (fy * 0.74 + 0.1),
        baseW * (1 + k),
        baseH * (1 + k),
      );
    }
  };
}
const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function words(text: string, max: number) {
  const parts = text
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .flatMap((w) => w.match(new RegExp(".{1," + max + "}", "gu")) || []);
  const result: string[] = [];
  for (const part of parts) {
    const j = result.length - 1;
    if (j >= 0 && result[j].length + part.length <= max)
      result[j] += " " + part;
    else result.push(part);
  }
  if (result.length > 1) {
    const j = result.length - 1;
    while (
      result[j - 1].includes(" ") &&
      result[j - 1].length > result[j].length + 7
    ) {
      const split = result[j - 1].lastIndexOf(" ");
      const next = result[j - 1].slice(split + 1) + " " + result[j];
      if (next.length > max || next.length > result[j - 1].length) break;
      result[j] = next;
      result[j - 1] = result[j - 1].slice(0, split);
    }
  }
  return result;
}

async function typeLayer(w: number, h: number, value: string, title = false) {
  if (!value) return null;
  const vertical = h > w,
    lines = words(value, vertical ? 21 : title ? 28 : 48);
  const size = Math.floor(
    Math.min(
      w * (vertical ? 0.065 : title ? 0.039 : 0.032),
      (h * 0.36) / (1.22 * lines.length),
    ),
  );
  const dy = Math.ceil(size * 1.22);
  const height = Math.ceil(dy * lines.length + h * (vertical ? 0.17 : 0.22));
  const y = title
    ? h * 0.12
    : height - h * (vertical ? 0.115 : 0.098) - dy * (lines.length - 1);
  // Render live type at output resolution, completely independent of camera
  // position. Raster bounds keep unusually wide writing inside the title safe.
  const row = await Promise.all(
    lines.map(async (line, i) => {
      const svg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${dy * 2}"><text x="${w}" y="${dy * 1.34}" text-anchor="middle" font-family="Georgia, DejaVu Serif, serif" font-size="${size}" fill="#fffaf2">${escape(line)}</text></svg>`,
      );
      const bitmap = await sharp(svg).trim({ threshold: 2 }).png().toBuffer();
      const img = await loadImage(bitmap);
      return {
        img,
        left: (w - Math.min(w * 0.886, img.width)) / 2,
        top: y + i * dy - img.height * 0.86,
      };
    }),
  );
  const canvas = createCanvas(w, height),
    ctx = canvas.getContext("2d");
  const falloff = ctx.createLinearGradient(
    0,
    title ? height : 0,
    0,
    title ? 0 : height,
  );
  falloff.addColorStop(0, "rgba(10,6,5,0)");
  falloff.addColorStop(0.56, "rgba(10,6,5,.45)");
  falloff.addColorStop(1, "rgba(10,6,5,.75)");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, w, height);
  ctx.shadowBlur = size * 0.13;
  ctx.shadowOffsetY = size * 0.04;
  ctx.shadowColor = "rgba(0,0,0,.9)";
  for (const { img, left, top } of row)
    ctx.drawImage(img, left, top, w - 2 * left, img.height);
  return await loadImage(canvas.toBuffer("image/png"));
}

type View = { picture: Draw; caption: Image | null };
type Film = {
  directorFile?: string;
  d: Draft;
  files: Map<string, string>;
  cuts: Shot[];
  w: number;
  h: number;
  camera?: Camera;
  signal?: AbortSignal;
  progress?: (done: number) => Promise<void>;
};

export async function* frames({
  directorFile,
  d,
  files,
  cuts,
  w,
  h,
  camera,
  signal,
  progress,
}: Film) {
  const canvas = createCanvas(w, h),
    ctx = canvas.getContext("2d");
  const blend = createCanvas(w, h),
    bx = blend.getContext("2d");
  const total = cuts.at(-1)!.end;
  const title = await typeLayer(w, h, d.name, true);
  const drawLayer = (img: Image, alpha: number, top: number) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, top);
    ctx.globalAlpha = 1;
  };
  // Director is one continuous source. Preserve its actual motion across
  // caption boundaries, including the short portrait edition. Fail closed
  // on a truncated recording rather than filling missing frames with photos.
  if(directorFile){
    const stream=footage(directorFile,w,h,total,signal,true);
    try{
      for(const [i,s] of cuts.entries()){
        const caption=await typeLayer(w,h,d.captions==="burn"?s.line:"");
        for(let frame=Math.round(s.start*fps);frame<Math.round(s.end*fps);frame++){
          signal?.throwIfAborted();
          const raw=await stream.next();
          if(raw.done)throw Error("Incomplete Director recording");
          ctx.putImageData(raw.value,0,0);
          const t=frame/fps;
          if(title && t<4.6)drawLayer(title,ease((t-0.12)/0.77)*ease((4.6-t)/0.95),0);
          if(caption)drawLayer(caption,Math.min(ease((t-s.start)/0.19),ease((s.end-t)/0.18)),h-caption.height);
          yield canvas.data();
        }
        if(progress)await progress(i+1);
      }
      if(!(await stream.next()).done) throw Error("Unexpected recording duration");
    }finally{await stream.return(undefined);}
    return;
  }
  async function load(i: number): Promise<View> {
    const s = cuts[i];
    const width = s.pair ? w / 2 : w;
    const make = async (id: string) => {
      const image = await developed(files.get(id)!, s, width, h);
      return camera
        ? camera(image, i, s, width, h)
        : rostrum(image, i, s, width, h, d.tone);
    };
    const left = await make(s.photo);
    const right = s.pair ? await make(s.pair) : null;
    const picture: Draw = right
      ? (context, t) => {
          for (const [j, draw] of [left, right].entries()) {
            context.save();
            context.translate(j * width, 0);
            context.beginPath();
            context.rect(0, 0, width, h);
            context.clip();
            draw(context, t);
            context.restore();
          }
        }
      : left;
    const caption = await typeLayer(w, h, d.captions === "burn" ? s.line : "");
    return { picture, caption };
  }
  // Pre-roll the incoming picture and continue the outgoing camera through
  // the overlap. Never shorten the voice, move the captions or lose a frame.
  let now = await load(0),
    prev: View | undefined,
    next: View | undefined;
  const overlap = (i: number) =>
    !cuts[i] || !i
      ? 0
      : Math.min(
          cuts[i - 1].length / 4,
          cuts[i].length / 4,
          cuts[i].chapter !== cuts[i - 1].chapter
            ? 0.64
            : d.tone === "Funny"
              ? 0.26
              : 0.48,
        );
  for (const [i, s] of cuts.entries()) {
    const clip=s.clip?footage(files.get(s.clip)!,w,h,s.length,signal):undefined;
    let clipLayer: import("@napi-rs/canvas").Canvas | undefined;
    let elapsed = -1;
    const before = overlap(i),
      after = overlap(i + 1);
    try{for (
      let frame = Math.round(s.start * fps);
      frame < Math.round(s.end * fps);
      frame++
    ) {
      signal?.throwIfAborted();
      const t = frame / fps,
        u = t - s.start,
        v = s.end - t;
      let back = now,
        front: View | undefined,
        opacity = 0;
      if (prev && u < before) {
        back = prev;
        front = now;
        opacity = ease(0.5 + (0.5 * u) / before);
      } else if (v < after) {
        next ??= await load(i + 1);
        front = next;
        opacity = ease(0.5 - (0.5 * v) / after);
      } else prev = undefined;
      back.picture(ctx, t);
      if (front) {
        front.picture(bx, t);
        ctx.globalAlpha = opacity;
        ctx.drawImage(blend, 0, 0);
        ctx.globalAlpha = 1;
      }
      if (clip) {
        const decoded = await clip.next();
        // Blend the last decoded frame back to the original camera move.
        // Keep all narration and captions on the original timeline.
        if (!decoded.done) {
          clipLayer ??= createCanvas(w, h);
          clipLayer.getContext("2d").putImageData(decoded.value, 0, 0);
          elapsed = u;
        }
        if (clipLayer && u - elapsed < 0.42) {
          ctx.globalAlpha =
            ease(u / 0.34) * ease(v / 0.45) * ease(1 - (u - elapsed) / 0.42);
          ctx.drawImage(clipLayer, 0, 0);
          ctx.globalAlpha = 1;
        }
      }
      if (title && t < 4.6)
        drawLayer(title, ease((t - 0.12) / 0.77) * ease((4.6 - t) / 0.95), 0);
      if (now.caption)
        drawLayer(
          now.caption,
          Math.min(ease(u / 0.19), ease(v / 0.18)),
          h - now.caption.height,
        );
      const exposure = Math.min(
        ease((t + 0.04) / 0.49),
        ease((total - t - 1 / fps) / 0.8),
      );
      if (exposure < 1) {
        ctx.fillStyle = "black";
        ctx.globalAlpha = 1 - exposure;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      yield canvas.data();
    }
    }finally{await clip?.return(undefined)}
    if (progress) await progress(i + 1);
    if (next) {
      prev = now;
      now = next;
      next = undefined;
    }
  }
}
