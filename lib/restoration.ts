import sharp from "sharp";
import { z } from "zod";
import { activeTerms, limits } from "./catalog";
import { colorizationEnabled } from "./restore-policy";
import { day, digest, ensure, limit, reserve, token } from "./db";
import type { Project, Session } from "./model";
import { update, usage } from "./projects";
import { load, put, remove } from "./store";
import type { Asset } from "./timeline";

const effects = z
  .object({
    auto: z.boolean(),
    exposure: z.number().int().min(-25).max(25),
    contrast: z.number().int().min(-25).max(25),
    sharpen: z.boolean(),
    dust: z.boolean(),
    upscale: z.boolean(),
    colorize: z.boolean(),
    crop: z.enum(["original", "portrait", "landscape"]),
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
  })
  .strict();
type Effects = z.infer<typeof effects>;
const pixelLimit = 2560 * 2560;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

/** Small light/dark dust flecks and hairline scratches only. The median
 * replaces isolated outliers, never fills a large missing area or guesses a face. */
async function dustRepair(pixels: Buffer, width: number, height: number) {
  const raw = { width, height, channels: 3 as const };
  const median = await sharp(pixels, { raw }).median(3).raw().toBuffer();
  const repaired = Buffer.from(pixels);
  const stride = width * 3;
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * stride + x * 3;
      const delta =
        pixels[i] +
        pixels[i + 1] +
        pixels[i + 2] -
        median[i] -
        median[i + 1] -
        median[i + 2];
      if (Math.abs(delta) < 190) continue;
      let likeNeighbours = 0;
      for (const offset of [
        -stride - 3,
        -stride,
        -stride + 3,
        -3,
        3,
        stride - 3,
        stride,
        stride + 3,
      ]) {
        const j = i + offset;
        const diff =
          Math.abs(pixels[j] - median[i]) +
          Math.abs(pixels[j + 1] - median[i + 1]) +
          Math.abs(pixels[j + 2] - median[i + 2]);
        if (diff < 86) likeNeighbours++;
      }
      if (likeNeighbours >= 6) median.copy(repaired, i, i, i + 3);
    }
  return repaired;
}

export async function enhance(input: Buffer, options: Effects) {
  const fx = effects.parse(options);
  const base = sharp(input, { limitInputPixels: pixelLimit, failOn: "error" })
    .rotate()
    .toColourspace("srgb")
    .removeAlpha();
  const { data, info } = await base.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  ensure(
    width > 0 && height > 0 && info.channels === 3,
    "Choose an RGB photograph.",
    422,
  );
  const corrected = fx.dust ? await dustRepair(data, width, height) : data;
  let image = sharp(corrected, { raw: { width, height, channels: 3 } });
  const contrast = 1 + fx.contrast / 100;
  let gain = 1 + fx.exposure / 100;
  const channels = [1, 1, 1];
  if (fx.auto) {
    const { channels: stats } = await image.stats();
    const grey = stats.reduce((sum, c) => sum + c.mean, 0) / 3;
    gain *= clamp(125 / Math.max(grey, 1), 0.88, 1.16);
    stats.forEach((c, i) => {
      channels[i] = clamp(grey / Math.max(c.mean, 1), 0.92, 1.08);
    });
  }
  image = image.linear(
    channels.map((c) => c * gain * contrast),
    channels.map(() => 128 * (1 - contrast)),
  );
  let w = width,
    h = height;
  if (fx.crop !== "original") {
    const ratio = fx.crop === "portrait" ? 4 / 5 : 16 / 9;
    w = Math.max(1, Math.min(width, Math.round(height * ratio)));
    h = Math.max(1, Math.min(height, Math.round(width / ratio)));
    image = image.extract({
      left: Math.round(((width - w) * fx.x) / 100),
      top: Math.round(((height - h) * fx.y) / 100),
      width: w,
      height: h,
    });
  }
  if (fx.upscale) {
    const factor = Math.min(2, 3840 / Math.max(w, h));
    if (factor > 1)
      image = image.resize(Math.round(w * factor), Math.round(h * factor), {
        kernel: "lanczos3",
        fit: "fill",
      });
  }
  if (fx.sharpen) image = image.sharpen({ sigma: 1, m1: 0.8, m2: 1.2 });
  return image.jpeg({ quality: 94, mozjpeg: true }).toBuffer();
}

// Optional authenticated provider contract: accept one metadata-free JPEG,
// return the same dimensions as JPEG or PNG. No project IDs or links leave the service.
async function colorized(input: Buffer, key: string) {
  ensure(colorizationEnabled(), "Colorization is unavailable.", 503);
  await reserve(Number(process.env.COLORIZATION_RESERVE_CENTS));
  const res = await fetch(process.env.COLORIZATION_URL!, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "image/jpeg",
      "Idempotency-Key": key,
      Authorization: "Bearer " + process.env.COLORIZATION_TOKEN,
    },
    body: new Uint8Array(input),
    signal: AbortSignal.timeout(20000),
  });
  ensure(
    res.ok &&
      res.body &&
      /^image\/(png|jpeg)(;|$)/i.test(res.headers.get("content-type") ?? ""),
    "Colorization could not finish.",
    503,
  );
  const reader = res.body.getReader(),
    chunks: Buffer[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      ensure(bytes <= limits.maxBytes, "Colorization could not finish.", 503);
      chunks.push(Buffer.from(value));
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const original = await sharp(input).metadata();
  const output = sharp(Buffer.concat(chunks), {
    limitInputPixels: 3840 * 3840,
  });
  const meta = await output.metadata();
  ensure(
    ["jpeg", "png"].includes(meta.format ?? "") &&
      meta.width === original.width &&
      meta.height === original.height,
    "Colorization could not finish.",
    503,
  );
  return output.jpeg({ quality: 94 }).toBuffer();
}

function validateBase(p: Project, base: string, create: boolean) {
  const asset = p.assets.find(
    (a) => a.id === base && a.kind === "photo" && !a.guest && !a.restoration,
  );
  ensure(
    p.rights && asset && p.kept,
    "Choose an approved photograph first.",
    422,
  );
  const max = activeTerms(p).restorations;
  ensure(max > 0, "Photo restoration is unavailable with this edition.", 422);
  const approved = new Set(
    p.assets.flatMap((a) =>
      a.restoration?.approved ? [a.restoration.base] : [],
    ),
  );
  ensure(
    approved.has(base) || approved.size < max,
    "Your photo restoration allowance is used up.",
    422,
  );
  if (create) {
    ensure(
      p.assets.filter((a) => a.restoration?.base === base).length < 3,
      "Choose one of your existing previews for this photo.",
      422,
    );
    ensure(
      p.assets.filter((a) => a.restoration).length < max * 3,
      "Your photo restoration allowance is used up.",
      422,
    );
  }
}
export async function restoration(
  p: Project,
  s: Session,
  b: Record<string, unknown>,
) {
  ensure(s.scope === "owner" && s.pid === p.id);
  if (b.approve === true) {
    return update(
      p.id,
      (v) => {
        const asset = v.assets.find(
          (a) => a.id === b.id && a.kind === "photo" && !a.guest,
        );
        ensure(asset?.restoration, "Choose a restoration preview first.", 422);
        validateBase(v, asset.restoration.base, false);
        asset.restoration.approved = true;
        return { id: asset.id };
      },
      s,
    );
  }
  const base = z.string().max(80).parse(b.id);
  const fx = effects.parse(b.effects);
  ensure(
    !fx.colorize || (b.permission === true && colorizationEnabled()),
    "Permission is required for external colorization.",
    403,
  );
  const hash = digest(JSON.stringify([p.id, base, fx]));
  const existing = (v: Project) =>
    v.assets.find((a) => a.restoration?.hash === hash);
  const cached = existing(p);
  if (cached) return { id: cached.id };
  validateBase(p, base, true);
  await limit("restore-" + p.id, 40, day);
  await limit("restore-" + base, 6, day);
  let source = await load(base);
  if (fx.colorize) source = await colorized(source, hash);
  const output = await enhance(source, fx);
  const id = token();
  const asset: Asset = {
    id,
    kind: "photo",
    format: "image/jpeg",
    seconds: 0,
    restoration: { base, hash, approved: false },
  };
  await put(id, output, asset.format);
  let committed = false;
  try {
    const saved = await update(
      p.id,
      (v) => {
        const prior = existing(v);
        if (prior) return prior.id;
        validateBase(v, base, true);
        v.assets.push(asset);
        return id;
      },
      s,
    );
    committed = saved === id;
    if (committed)
      await usage(p, "restoration", 1, "photo", fx.colorize ? null : 0);
    return { id: saved };
  } finally {
    if (!committed) await remove([id]);
  }
}
