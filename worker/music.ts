import { readFileSync, statSync } from "node:fs";
import path from "node:path";

// CC0 stereo samples, 22.05 kHz signed PCM16. See docs/media-rights.md.
const rate = 24000,
  voices = new Map<string, Int16Array>();
const keys = [36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76],
  strings = [43, 50, 53, 57, 60, 64];
const ramp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export function checkInstruments() {
  const required = [
    ...keys.map((key) => "key" + key),
    ...strings.map((key) => "bow" + key),
  ];
  for (const id of required) {
    const file = path.resolve("worker/assets/instruments", id + ".pcm");
    const info = statSync(file, { throwIfNoEntry: false });
    if (!info?.size || info.size % 4 !== 0)
      throw Error("Instrument samples missing or incomplete");
  }
}

function perform(length: number,score?:'morning'|'waltz') {
  const l = new Float32Array(rate * length),
    r = new Float32Array(l.length);
  function play(
    at: number,
    pitch: number,
    level: number,
    hold: number,
    bow = false,
  ) {
    const from = Math.round(at * rate);
    if (from >= l.length) return;
    const nearest = (bow ? strings : keys).reduce((a, b) =>
      Math.abs(a - pitch) <= Math.abs(b - pitch) ? a : b,
    );
    const id = (bow ? "bow" : "key") + nearest;
    let samples = voices.get(id);
    if (!samples) {
      const data = readFileSync(
        path.resolve("worker/assets/instruments", id + ".pcm"),
      );
      samples = new Int16Array(data.buffer, data.byteOffset, data.length / 2);
      voices.set(id, samples);
    }
    const step = (22050 / rate) * 2 ** ((pitch - nearest) / 12);
    const attack = rate * (bow ? Math.min(1.6, hold * 0.38) : 0.009);
    const decay =
      rate * (bow ? Math.min(hold * 0.48, 1.56) : Math.min(hold * 0.4, 1.15));
    const duration = Math.min(hold * rate, (samples.length / 2 - 1) / step);
    const soften = bow ? 0.24 : level * 0.52 + 0.15;
    let a = 0,
      b = 0;
    for (let i = 0; i < duration && i + from < l.length; i++) {
      const t = i * step,
        index = Math.floor(t) * 2,
        f = t - index / 2;
      const gain = level * ramp(i / attack) * ramp((duration - i) / decay);
      a += ((1 - f) * samples[index] + f * samples[index + 2] - a) * soften;
      b += ((1 - f) * samples[index + 1] + f * samples[index + 3] - b) * soften;
      l[from + i] += a * gain;
      r[from + i] += b * gain;
    }
  }
  if(score){
    // Six 3/4 bars at 72 bpm. The breakfast theme moves in eighths over an
    // open G bass. The dance emphasizes a low downbeat and two light chords.
    const waltz=score==="waltz",beat=60/72;
    const harmony=waltz?[[41,48,57,60],[45,52,57,60],[46,53,58,62],[43,50,58,62],[36,43,55,64],[41,48,57,60]]:
      [[43,50,59,62],[40,47,55,59],[36,43,55,64],[45,52,57,60],[38,45,54,62],[43,50,55,59]];
    const tune=waltz?[[69,72,77],[76,72,69],[70,74,77],[74,70,67],[67,72,76],[77,72,65]]:
    [[67,71,74],[76,74,71],[72,71,67],[69,72,76],[74,69,66],[67,71,74]];
    for(let bar=0;bar<6;bar++){
      const at=bar*3*beat,[bass,fifth,third,high]=harmony[bar];
      play(at,bass,.39,3.2);play(at+.06,fifth,.21,2.9);
      play(at,third,.19,3.6,true);play(at+.22,fifth,.11,3.4,true);
      for(let j=0;j<3;j++){
        const when=at+j*beat;
        if(waltz&&j){play(when,third,.17,1.16);play(when+.022,high,.15,1.25)}
        if(!waltz&&bar<5)play(when+beat*.5,j===1?high:third,.145,1.4);
        play(when+(waltz?.03:.09),tune[bar][j],j===0?.35:bar===5?.16:.26,2.2);
      }
    }
  } else {
  // Original four-bar theme. Broken voicings and a rubato right hand leave
  // a rest before the resolution. Chords ring across picture edits.
  const changes = [
    [41, 48, 57, 64, 67, 72, 53],
    [45, 52, 60, 64, 67, 71, 52],
    [43, 50, 55, 62, 67, 69, 50],
    [36, 43, 55, 60, 64, 67, 48],
    [40, 47, 55, 59, 64, 67, 52],
    [41, 48, 57, 60, 65, 69, 53],
    [45, 52, 55, 60, 64, 72, 57],
    [43, 50, 57, 62, 67, 71, 55],
  ];
  const bars = Math.max(4, Math.round(length / 3.75));
  for (let i = 0; i < bars; i++) {
    const last = bars - i - 1,
      closing = last === 0;
    const start = (i * length) / bars,
      span = length / bars,
      verse = Math.floor(i / 4) % 3;
    const [bass, fifth, mid, low, top, high, bow] =
      changes[last < 2 ? 3 - last : i % 8];
    const weight = closing ? 1.05 : 1 - verse * 0.09;
    const key = (beat: number, note: number, v: number, duration = 1.3) =>
      play(start + beat * span, note, v * weight, duration * span);
    key(0.025, bass, 0.29);
    key(0.056, fifth, 0.16, 1.09);
    key(0.086, mid, 0.21);
    key(0.098, low, 0.18, 1.1);
    if (closing) {
      key(0.245, top, 0.36);
      key(0.441, high, 0.19);
      key(0.478, 72, 0.21);
    } else if (last === 1) {
      key(0.127, high, 0.29, 0.81);
      key(0.309, top, 0.25, 0.76);
    } else if ((verse + i) % 3 === 0) {
      key(0.121, high, 0.375);
      key(0.535, top, 0.26, 0.96);
      key(0.78, low, 0.22);
    } else if (i % 2) {
      key(0.137, top, 0.29);
      key(0.445, high, 0.27, 1.08);
    } else {
      key(0.21, low + 12, 0.22);
      key(0.53, top, 0.26, 1.02);
      key(0.731, mid, 0.15);
    }
    if (verse !== 2 || i % 2 === 1 || last < 3) {
      play(
        Math.max(0, start - 0.55),
        bow,
        i === 0 ? 0.12 : 0.24,
        span + 1.42,
        true,
      );
      if (i % 2 === 1 || last < 2)
        play(start - 0.35, mid + 7, 0.094, span + 1, true);
    }
  }
  }
  // A short diffuse stereo tail. Feedback is attenuated and low-passed.
  let a = 0,
    b = 0;
  for (let i = 3600; i < l.length; i++) {
    a += 0.27 * (r[i - 1859] * 0.17 + l[i - 3347] * 0.14 - a);
    b += 0.27 * (l[i - 2077] * 0.17 + r[i - 3533] * 0.14 - b);
    l[i] += a;
    r[i] += b;
  }
  return [l, r];
}

// Sample-only sound design. A low suspension hum, filtered road noise and
// a passing rush of air fade into silence as the daughter's memory returns.
function road(l: Float32Array, r: Float32Array) {
  let a = 0,
    b = 0,
    c = 0,
    d = 0,
    seed = 38739;
  const white = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648;
  for (let i = 0; i < Math.min(l.length, rate * 10); i++) {
    const t = i / rate;
    a += 0.042 * (white() - a);
    b += 0.04 * (white() - b);
    c += 0.19 * (white() - c);
    d += 0.006 * (a + b - d);
    const near = Math.exp(-(((t - 5.04) / 0.57) ** 2));
    const gain =
      720 *
      ramp(t / 0.52) *
      ramp((9.6 - t) / 1.56) *
      (1 + 0.17 * Math.sin(t * 2.4) + near * 0.8);
    const hum =
      0.21 * Math.sin(t * 330 + 1.7 * Math.sin(t * 2.6)) +
      0.09 * Math.sin(t * 660 + 2.8 * Math.sin(t * 2.6));
    l[i] += (hum + a * 2.5 - d + c * (0.33 + near)) * gain;
    r[i] += (hum + b * 2.5 - d + c * (0.33 + near)) * gain;
  }
}

export function soundtrack(
  dialogue: Int16Array,
  music: boolean,
  drive = false,
  score?:'morning'|'waltz',
) {
  const out = Buffer.alloc(dialogue.length * 4);
  const length = dialogue.length / 48000;
  const bed = music ? perform(length,score) : null;
  if (bed && drive) road(bed[0], bed[1]);
  // Detect actual dialogue in 10 ms blocks. Anticipate each phrase, bridge
  // word gaps and recover gradually instead of switching gain at each edit.
  const blocks = Math.ceil(dialogue.length / 480),
    duck = new Float32Array(blocks);
  if (bed)
    for (let i = 0; i < blocks; i++) {
      let power = 0;
      for (let n = i * 480; n < Math.min(dialogue.length, i * 480 + 480); n++)
        power += dialogue[n] ** 2;
      if (power > 480 * 135 ** 2)
        for (let j = Math.max(0, i - 32); j < Math.min(blocks, i + 82); j++) {
          duck[j] = Math.max(
            duck[j],
            j < i ? ramp(1 - (i - j) / 32) : ramp((i + 82 - j) / 65),
          );
        }
    }
  const pcm = new Int16Array(out.buffer, out.byteOffset, out.length / 2);
  const limit = (n: number) =>
    Math.abs(n) <= 20800
      ? n * 1.17
      : Math.sign(n) *
        (24336 + 4250 * Math.tanh((Math.abs(n) * 1.17 - 24336) / 4250));
  for (let i = 0; i < dialogue.length; i++) {
    let left = 0,
      right = 0;
    if (bed) {
      const j = Math.floor(i / 2),
        k = Math.min(j + (i % 2), bed[0].length - 1);
      const t = i / 48000,
        block = Math.floor(i / 480),
        frac = i / 480 - block;
      const side =
        duck[block] * (1 - frac) + (duck[block + 1] ?? duck[block]) * frac;
      const volume =
        1.12 * (1 - 0.51 * side) * ramp(t / 0.24) * ramp((length - t) / 1.58);
      left = (bed[0][j] + bed[0][k]) * 0.5 * volume;
      right = (bed[1][j] + bed[1][k]) * 0.5 * volume;
    }
    pcm[2 * i] = limit(dialogue[i] + left);
    pcm[2 * i + 1] = limit(dialogue[i] + right);
  }
  return out;
}
