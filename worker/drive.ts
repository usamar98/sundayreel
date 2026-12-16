import {
  createCanvas,
  loadImage,
  type Image,
  type SKRSContext2D as Context,
} from "@napi-rs/canvas";
import sharp from "sharp";
import { ease, type Camera, type Draw } from "./camera";

// These cues belong only to The Long Way Home. Camera positions, light sources
// and the mirror silhouette are registered to its three licensed plates.
const { sin, cos, PI } = Math;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function randomSource(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function light(
  ctx: Context,
  x: number,
  y: number,
  r: number,
  strength: number,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,242,193,${strength})`);
  g.addColorStop(0.27, `rgba(255,181,88,${strength * 0.51})`);
  g.addColorStop(1, "rgba(247,124,34,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function dust(
  ctx: Context,
  w: number,
  h: number,
  t: number,
  x: number,
  y: number,
  alpha: number,
) {
  const random = randomSource(47);
  for (let i = 0; i < 95; i++) {
    const z = 0.4 + random() * 0.94;
    const dx = (random() - 0.5) * w * 0.62 + sin(t * 0.63 + i) * w * 0.017 * z;
    const dy = (random() - 0.5) * h * 0.81 + cos(t * 0.35 + i) * h * 0.04 * z;
    const size = (0.0003 + random() ** 3 * 0.00146) * w * z;
    ctx.fillStyle = `rgba(255,232,183,${clamp(alpha * (0.55 + 0.45 * sin(t + i)) * Math.exp(-(dx * dx + dy * dy) / (w * w * 0.046)))})`;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, size, 0, 2 * PI);
    ctx.fill();
  }
}
async function soft(photo: Image, amount: number) {
  const c = createCanvas(photo.width, photo.height);
  c.getContext("2d").drawImage(photo, 0, 0);
  return loadImage(
    await sharp(c.toBuffer("image/png")).blur(amount).png().toBuffer(),
  );
}

// Passing light through gaps in the trees falls across the fabric. A slight
// suspension bounce is shared by the interior and the following exterior.
const bounce = (t: number) =>
  0.0017 * sin(9.1 * t) + 0.0013 * sin(13 * t + 0.7) + 0.0006 * cos(21.2 * t);
async function detail(photo: Image, w: number, h: number): Promise<Draw> {
  const blurred = await soft(photo, 9);
  const trees = await loadImage(
    await sharp("public/stills/meadow.webp")
      .resize(740, 370)
      .blur(6.5)
      .png()
      .toBuffer(),
  );
  return (ctx, t) => {
    const u = clamp(t / 5.5),
      p = u * 0.47 + ease(u) * 0.53;
    const width = w * (1.355 - 0.304 * p),
      height = (width * photo.height) / photo.width;
    const x = (w - width) * (0.155 + 0.53 * p),
      y = (h - height) * (0.62 - 0.55 * p) + h * bounce(t) * 0.65;
    ctx.drawImage(photo, x, y, width, height);
    if (t < 0.95) {
      ctx.globalAlpha = 0.84 * ease(1 - t / 0.95);
      ctx.drawImage(blurred, x, y, width, height);
      ctx.globalAlpha = 1;
    }
    // Moving tree reflections are confined to the two rear panes.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 1536, height / 1024);
    ctx.beginPath();
    ctx.moveTo(721, -3);
    ctx.lineTo(995, -3);
    ctx.lineTo(1013, 128);
    ctx.lineTo(701, 83);
    ctx.closePath();
    ctx.moveTo(1047, -3);
    ctx.lineTo(1537, -3);
    ctx.lineTo(1537, 144);
    ctx.lineTo(1151, 142);
    ctx.lineTo(1143, 130);
    ctx.lineTo(1135, 142);
    ctx.lineTo(1065, 136);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = 0.86;
    ctx.drawImage(trees, -1000 + 181 * t, -334, 2750, 908);
    ctx.restore();
    for (const [time, speed, depth, span] of [
      [0.38, 0.95, 0.42, 0.41],
      [1.31, 1.17, 0.36, 0.35],
      [1.58, 1.17, 0.22, 0.14],
      [3, 1.41, 0.4, 0.38],
      [3.5, 1.41, 0.3, 0.27],
      [4.27, 1.24, 0.42, 0.32],
    ]) {
      const center = (t - time) * w * speed;
      const radius = span * w;
      if (center > 1.5 * w + radius || center < -radius) continue;
      const shadow = ctx.createLinearGradient(
        center - radius,
        0,
        center + radius,
        -radius * 0.79,
      );
      shadow.addColorStop(0, "rgba(4,12,19,0)");
      shadow.addColorStop(0.46, `rgba(12,15,20,${depth})`);
      shadow.addColorStop(0.67, `rgba(10,11,13,${depth * 0.76})`);
      shadow.addColorStop(1, "rgba(11,15,18,0)");
      ctx.fillStyle = shadow;
      ctx.fillRect(0, 0, w, h);
    }
    const shine = 0.18 + 0.095 * cos(3.8 * t) + ease((t - 4.28) / 0.9) * 0.52;
    light(ctx, w * (0.86 - 0.29 * p), h * 0.01, w * 0.73, shine);
    dust(ctx, w, h, t, w * 0.44, h * 0.39, 0.45);
  };
}

// One strip of upright stems at a known distance. Bake a horizontal
// 180-degree shutter into each strip at its projected speed, including
// coverage at the transparent tips. The roots and heads move together.
function verge(
  w: number,
  focal: number,
  z: number,
  speed: number,
  seed: number,
) {
  const rand = randomSource(seed),
    scale = focal / z;
  const width = Math.ceil(w * 1.52),
    height = Math.ceil(scale * 1.52);
  const sheet = createCanvas(width, height),
    c = sheet.getContext("2d");
  const color = clamp(z / 68),
    base = height * 0.78;
  const stops = [
    [58, 41, 22],
    [122, 81, 35],
    [140, 102, 53],
    [63, 56, 24],
    [222, 169, 87],
    [211, 153, 71],
  ];
  const shade = (rgb: number[], b: number) =>
    "rgb(" + rgb.map((v) => Math.min(255, Math.round(v * b))).join(",") + ")";
  const sun = 0.58 + color * 0.72;
  c.fillStyle = shade(stops[1], sun * 0.75);
  c.fillRect(0, base, width, height);
  for (let i = 0; i < width * 3; i++) {
    const x = rand() * width;
    const cluster =
      0.68 +
      0.115 * sin((54 * x) / width + seed) +
      0.11 * sin((29 * x) / width) +
      0.085 * cos((131 * x) / width);
    const length =
      scale * cluster * (0.1 + rand() * 0.93 + 0.37 * rand() ** 12);
    const tip = height * 0.84 - length,
      drift = (rand() - 0.34) * 0.35 * length;
    const tone = stops[Math.floor(rand() * stops.length)];
    c.strokeStyle = shade(
      tone,
      sun *
        (0.34 + 0.88 * rand()) *
        (0.89 +
          0.18 * cos((19 * x) / width + seed) +
          0.16 * sin((51 * x) / width)),
    );
    c.lineWidth = Math.max(0.75, 0.008 * scale);
    c.beginPath();
    c.moveTo(x, base + 0.1 * height);
    c.quadraticCurveTo(x + drift * 0.21, tip + length * 0.45, x + drift, tip);
    c.stroke();
    if (rand() < 0.29) {
      c.fillStyle = shade(
        stops[rand() < 0.4 ? 4 : 5],
        (0.55 + rand() * 0.73) * sun,
      );
      c.beginPath();
      c.ellipse(
        x + drift,
        tip,
        Math.max(0.55, 0.008 * scale),
        0.037 * scale,
        (drift / length) * 1.6,
        0,
        2 * PI,
      );
      c.fill();
    }
  }
  const pixels = c.getImageData(0, 0, width, height);
  const radius = Math.max(1, Math.round((speed * scale) / 96));
  const line = new Float32Array(4 * width);
  for (let y = 0; y < height; y++) {
    const start = y * 4 * width;
    for (let x = 0; x < width; x++) {
      const i = x * 4,
        alpha = pixels.data[start + i + 3];
      line[i + 3] = alpha;
      for (let k = 0; k < 3; k++)
        line[i + k] = pixels.data[start + i + k] * alpha;
    }
    const sum = [0, 0, 0, 0];
    for (let x = -radius; x <= radius; x++)
      for (let k = 0; k < 4; k++) sum[k] += line[4 * ((x + width) % width) + k];
    for (let x = 0; x < width; x++) {
      const i = start + 4 * x;
      pixels.data[i + 3] = sum[3] / (2 * radius + 1);
      if (sum[3])
        for (let k = 0; k < 3; k++) pixels.data[i + k] = sum[k] / sum[3];
      const enter = 4 * ((x + radius + 1) % width),
        exit = 4 * ((x - radius + width) % width);
      for (let k = 0; k < 4; k++) sum[k] += line[enter + k] - line[exit + k];
    }
  }
  c.putImageData(pixels, 0, 0);
  return (ctx: Context, dt: number, horizon: number, yaw: number) => {
    const slide =
      (dt * speed * scale + width * randOffset(seed) - w * yaw) % width;
    const y = horizon + scale * 0.55;
    const left = slide > 0 ? slide - width : slide;
    ctx.drawImage(sheet, left, y);
    if (left + width < w) ctx.drawImage(sheet, left + width - 0.5, y);
  };
}
const randOffset = (seed: number) => 0.5 + 0.46 * sin(seed * 583.23);

async function roadside(photo: Image, w: number, h: number): Promise<Draw> {
  const scale = 1.39,
    tw = Math.round(w * scale),
    th = Math.round((tw * photo.height) / photo.width);
  const window = await loadImage(
    await sharp("worker/assets/the-long-way-home/window.webp")
      .blur(1.48)
      .png()
      .toBuffer(),
  );
  const glass = await loadImage(
    await sharp("public/stills/meadow.webp")
      .resize(540, 200)
      .blur(9)
      .png()
      .toBuffer(),
  );
  const horizon = 0.608 * th,
    speed = 10.5,
    focal = w * 0.92,
    far = 241;
  const rows = [35, 26, 20, 15, 11.2, 8.2, 6, 4.6].map((z, i) =>
    verge(w, focal, z, speed, 329 + i),
  );
  const passage = (ctx: Context, t: number) => {
    const dt = t - 6.85,
      yaw = -0.005 * dt + 0.005 * sin(1.8 * t);
    const x = (w - tw) / 2 + (dt * speed * focal) / far - w * yaw;
    const lift = h * (-0.337 - 0.011 * dt + 0.006 * sin(t * 2.7) + bounce(t));
    ctx.drawImage(photo, x, lift, tw, th);
    const sunX = x + tw * 0.408,
      sunY = lift + 0.404 * th;
    for (const row of rows) row(ctx, dt, lift + horizon, yaw);
    light(ctx, sunX, lift + horizon, w * 0.35, 0.23);
    // The close fence and utility poles have separate world coordinates,
    // occluding the sun briefly as the car passes.
    const fenceZ = 10.8,
      horizonY = lift + horizon;
    const fenceTop = horizonY + (focal * 0.72) / fenceZ;
    const rail = ctx.createLinearGradient(0, fenceTop, 0, fenceTop + 0.18 * h);
    rail.addColorStop(0, "rgba(37,24,17,.48)");
    rail.addColorStop(1, "rgba(46,35,20,.04)");
    ctx.fillStyle = rail;
    for (let i = 0; i < 3; i++)
      ctx.fillRect(0, fenceTop + (0.014 + i * 0.046) * h, w, h * 0.0036);
    for (let i = -9; i < 10; i++) {
      const pos =
        0.5 * w - w * yaw + ((dt * speed + i * 4.36) * focal) / fenceZ;
      if (pos < -0.055 * w || pos > w * 1.055) continue;
      const size = w * (0.021 + 0.0018 * sin(i * 32)),
        post = ctx.createLinearGradient(pos - size, 0, pos + size, 0);
      post.addColorStop(0, "rgba(26,16,11,0)");
      post.addColorStop(0.35, "rgba(32,21,12,.53)");
      post.addColorStop(0.59, "rgba(32,23,15,.64)");
      post.addColorStop(1, "rgba(55,29,7,0)");
      ctx.fillStyle = post;
      ctx.fillRect(
        pos - size,
        fenceTop - h * (0.009 + 0.006 * cos(i * 26)),
        size * 2,
        0.57 * h,
      );
    }
    let intensity = 0.38 + 0.12 * sin(t * 2);
    for (const time of [5.33, 8.41]) {
      const pos = ((t - time) * speed * focal) / 6.6 + 0.5 * w;
      const width = w * 0.041;
      if (pos < -width || pos > w + width) continue;
      const pole = ctx.createLinearGradient(
        pos - width,
        0,
        pos + width,
        -width * 0.061,
      );
      pole.addColorStop(0, "rgba(21,13,8,0)");
      pole.addColorStop(0.33, "rgba(29,19,12,.9)");
      pole.addColorStop(0.68, "rgba(26,17,12,.97)");
      pole.addColorStop(1, "rgba(61,42,28,0)");
      ctx.fillStyle = pole;
      ctx.fillRect(0, 0, w, h);
      intensity *= clamp(Math.abs(pos + 0.015 * w - sunX) / (0.07 * w));
    }
    const move = clamp((t - 4.5) / 5);
    const z = 1.105 - 0.06 * move;
    ctx.save();
    ctx.translate(
      -w * (0.012 + 0.021 * move),
      h * (-0.109 + 0.008 * sin(t * 1.8) - bounce(t)),
    );
    ctx.scale((w * z) / 1672, (h * z) / 941);
    ctx.drawImage(window, 0, 934, 1672, 7, 0, 935, 1672, 105);
    ctx.drawImage(window, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(93, 506);
    ctx.quadraticCurveTo(104, 475, 149, 478);
    ctx.lineTo(309, 483);
    ctx.quadraticCurveTo(356, 486, 341, 525);
    ctx.lineTo(275, 687);
    ctx.lineTo(125, 704);
    ctx.quadraticCurveTo(81, 709, 85, 650);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = 0.4;
    ctx.drawImage(glass, -152 - dt * 70, 467, 732, 250);
    ctx.restore();
    ctx.restore();
    light(ctx, sunX, sunY, w * 0.53, intensity);
    light(
      ctx,
      w * 0.5 + (w * 0.5 - sunX) * 1.4,
      h * 0.5 + (h * 0.5 - sunY) * 1.4,
      w * 0.113,
      0.087,
    );
    dust(ctx, w, h, t, sunX, sunY, 0.24);
  };
  return passage;
}

function reunion(photo: Image, w: number, h: number): Draw {
  return (ctx, t) => {
    const u = clamp((t - 8.5) / 6.5);
    const p = 1 - (1 - u) ** 1.7;
    const width = w * (1.015 + 0.185 * p),
      height = (width * photo.height) / photo.width;
    const x = (w - width) * (0.52 + 0.1 * (1 - p)),
      y = (h - height) * (0.12 + 0.07 * p);
    ctx.drawImage(photo, x, y, width, height);
    const sunX = x + width * 0.456,
      sunY = y + height * 0.212;
    light(
      ctx,
      sunX,
      sunY,
      0.414 * w,
      0.11 + 0.28 * ease((10.15 - t) / 1.45) + 0.034 * sin(2.6 * t),
    );
    dust(ctx, w, h, t, sunX, sunY, 0.34);
  };
}
export const longWayHome: Camera = async (photo, i, s, w, h) => {
  if (i === 0) return detail(photo, w, h);
  if (i === 1) return roadside(photo, w, h);
  return reunion(photo, w, h);
};
