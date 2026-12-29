/**
 * Composes the loading film's soundtrack into public/audio/charge.mp3: `node scripts/film/score.mjs` (needs ffmpeg).
 * A battle march in the match music's own scale (D Phrygian, see match/audio/score.ts), sixteen bars that loop.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const RATE = 44100;
const BEAT = 60 / 126;
const BAR = BEAT * 4;
const BARS = 16;
const LOOP = BAR * BARS;
/** Played past the loop's end, so the player can jump back inside material that matches on both sides. */
const OVERLAP = 0.25;
/** The second pass is the one kept: it already carries the tails of the first. */
const TOTAL = Math.ceil((LOOP * 2 + OVERLAP) * RATE);

const dry = [new Float32Array(TOTAL), new Float32Array(TOTAL)];
const wet = [new Float32Array(TOTAL), new Float32Array(TOTAL)];

let seed = 20261228;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Adds `voice(t, seconds)` at both passes, panned (-1 to 1), with `send` of it into the hall. */
function put(at, seconds, pan, volume, send, voice) {
  const left = Math.cos(((pan + 1) * Math.PI) / 4) * volume;
  const right = Math.sin(((pan + 1) * Math.PI) / 4) * volume;
  const samples = new Float32Array(Math.floor(seconds * RATE));
  for (let i = 0; i < samples.length; i++) samples[i] = voice(i / RATE, seconds);
  for (const pass of [0, LOOP]) {
    const start = Math.round((at + pass) * RATE);
    for (let i = 0; i < samples.length && start + i < TOTAL; i++) {
      dry[0][start + i] += samples[i] * left;
      dry[1][start + i] += samples[i] * right;
      wet[0][start + i] += samples[i] * left * send;
      wet[1][start + i] += samples[i] * right * send;
    }
  }
}

/** A band-limited saw by its harmonics, `bright` thinning the upper ones; `players` slightly out of tune with each other. */
function bowed(midi, players, bright) {
  const voices = Array.from({ length: players }, (_, index) => ({
    pitch: hz(midi) * 2 ** (((index - (players - 1) / 2) * 7) / 1200),
    phase: random(),
  }));
  const harmonics = Math.min(18, Math.floor(7000 / hz(midi)));
  return (t, open = 1) => {
    let sum = 0;
    for (const { pitch, phase } of voices) {
      for (let h = 1; h <= harmonics; h++) {
        sum += Math.sin(2 * Math.PI * h * (pitch * t + phase)) * (Math.exp(-h / (bright * open)) / Math.sqrt(h));
      }
    }
    return sum / players;
  };
}

const swell = (t, seconds, attack, release) =>
  Math.min(1, t / attack) * Math.min(1, Math.max(0, seconds - t) / release);

/** Short, digging bow strokes. */
function stroke(at, midi, volume, pan) {
  const tone = bowed(midi, 3, 5);
  put(
    at,
    0.24,
    pan,
    volume,
    0.25,
    (t, s) => tone(t, 0.5 + Math.exp(-t * 18)) * Math.min(1, t / 0.006) * Math.exp(-t * 11) * swell(t, s, 0.001, 0.03),
  );
}

/** Horns: the brightness opens with the breath. */
function horn(at, midi, seconds, volume, pan) {
  const tone = bowed(midi, 3, 3.6);
  put(at, seconds, pan, volume, 0.5, (t, s) => {
    const breath = swell(t, s, 0.12, 0.25);
    return tone(t, 0.45 + 0.75 * breath * Math.min(1, t / 0.5)) * breath;
  });
}

/** Voices on an "ah": a slow vibrato over soft harmonics with the vowel's own peaks. */
function choir(at, midi, seconds, volume, pan) {
  const pitch = hz(midi);
  const singers = [-9, -3, 4, 10].map((cents) => ({
    ratio: 2 ** (cents / 1200),
    phase: random() * 6.28,
    rate: 4.6 + random(),
  }));
  const vowel = (f) =>
    Math.exp(-(((f - 750) / 260) ** 2)) + 0.6 * Math.exp(-(((f - 1200) / 300) ** 2)) + 0.18 * Math.exp(-f / 900);
  put(at, seconds, pan, volume, 0.8, (t, s) => {
    let sum = 0;
    for (const { ratio, phase, rate } of singers) {
      const angle = 2 * Math.PI * pitch * ratio * t + 0.05 * (pitch / 100) * Math.sin(rate * 6.28 * t + phase) + phase;
      for (let h = 1; h * pitch < 3200; h++) sum += Math.sin(h * angle) * vowel(h * pitch) * 0.5;
    }
    return (sum / singers.length) * swell(t, s, 0.5, 0.6);
  });
}

/** A great skin drum: the pitch drops as the skin settles, with the slap of the stick on top. */
function drum(at, volume, pitch = 52, pan = 0) {
  let last = 0;
  put(at, 0.9, pan, volume, 0.45, (t) => {
    last += 0.22 * (random() * 2 - 1 - last);
    const body = Math.sin(2 * Math.PI * (pitch * t + pitch * 0.09 * (1 - Math.exp(-t * 26))));
    return body * Math.exp(-t * 6.5) + last * Math.exp(-t * 55) * 1.1;
  });
}

/** Rim and rattle between the big beats. */
function tick(at, volume, pan) {
  let last = 0;
  put(at, 0.12, pan, volume, 0.3, (t) => {
    const hiss = random() * 2 - 1;
    const high = hiss - last;
    last = hiss;
    return high * Math.exp(-t * 60) + Math.sin(2 * Math.PI * 340 * t) * Math.exp(-t * 70) * 0.7;
  });
}

/** A cymbal swelling into the next section. */
function rise(at, seconds, volume) {
  let last = 0;
  put(at, seconds, 0, volume, 0.6, (t, s) => {
    const hiss = random() * 2 - 1;
    const high = hiss - last;
    last = hiss;
    return high * (t / s) ** 3 * Math.min(1, (s - t) / 0.02);
  });
}

/** Roots and chords, two bars each: Dm, E♭, Cm, Dm, B♭, Gm, E♭, Dm (up to the flat second and home). */
const CHORDS = [
  [38, [50, 53, 57]],
  [39, [51, 55, 58]],
  [36, [48, 51, 55]],
  [38, [50, 53, 57]],
  [34, [46, 50, 53]],
  [43, [43, 50, 58]],
  [39, [51, 55, 58]],
  [38, [50, 57, 62]],
];
/** The gallop under everything, in eighths-and-sixteenths of a bar, and its steps over the root. */
const GALLOP = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15];
const LEAPS = { 0: 12, 6: 13, 8: 12, 12: 15, 14: 13 };
/** The horns' call over the second half: [bar, beat, beats held, note]. */
const CALL = [
  [8, 0, 3, 65],
  [8, 3, 1, 67],
  [9, 0, 2, 65],
  [9, 2, 2, 62],
  [10, 0, 3, 67],
  [10, 3, 1, 69],
  [11, 0, 4, 70],
  [12, 0, 3, 70],
  [12, 3, 1, 67],
  [13, 0, 2, 67],
  [13, 2, 2, 63],
  [14, 0, 3, 65],
  [14, 3, 1, 63],
  [15, 0, 3, 62],
];

for (let bar = 0; bar < BARS; bar++) {
  const at = bar * BAR;
  const [root, chord] = CHORDS[Math.floor(bar / 2)];
  const full = bar >= 8;
  for (const step of GALLOP) {
    const accent = step % 4 === 0 ? 1 : 0.62;
    stroke(at + (step * BEAT) / 4, root + (LEAPS[step] ?? 0), 0.2 * accent, -0.35);
    stroke(at + (step * BEAT) / 4 + 0.004, root + 12 + (LEAPS[step] ?? 0) * 0.5 * 2, 0.09 * accent, 0.35);
  }
  drum(at, 0.95);
  drum(at + BEAT * 2.5, 0.6, 58, -0.2);
  if (bar >= 4) drum(at + BEAT * 1.5, 0.4, 66, 0.3);
  if (full) for (const beat of [1, 3]) drum(at + BEAT * beat, 0.6, 60, 0.2);
  for (let step = 0; step < 16; step++) {
    if (bar >= 2 && step % 4 !== 0)
      tick(at + (step * BEAT) / 4, (step % 2 ? 0.05 : 0.09) * (full ? 1.3 : 1), step % 2 ? 0.5 : -0.5);
  }
  if (bar % 2 === 0) {
    const held = BAR * 2;
    if (bar >= 4) chord.forEach((midi, index) => horn(at, midi, held, full ? 0.11 : 0.085, (index - 1) * 0.4));
    if (bar >= 4) horn(at, root, held, 0.12, 0);
    if (full) chord.forEach((midi, index) => choir(at, midi + 12, held + 0.3, 0.16, (index - 1) * 0.6));
  }
  // A roll into the second half and back to the top.
  if (bar === 7 || bar === 15) {
    for (let step = 8; step < 16; step++)
      drum(at + (step * BEAT) / 4, 0.2 + (step - 8) * 0.07, 62 + step, (step % 2) * 0.6 - 0.3);
    rise(at, BAR, 0.12);
  }
}
for (const [bar, beat, held, midi] of CALL) {
  horn(bar * BAR + beat * BEAT, midi, held * BEAT, 0.17, 0.15);
  horn(bar * BAR + beat * BEAT, midi - 12, held * BEAT, 0.12, -0.15);
}

/** The hall: parallel combs into two all-passes, a little different on each side. */
function hall(input, spread) {
  const out = new Float32Array(TOTAL);
  for (const [ms, back] of [
    [29.7, 0.83],
    [37.1, 0.81],
    [41.1, 0.8],
    [43.7, 0.78],
    [53.3, 0.76],
  ]) {
    const size = Math.round(((ms + spread) / 1000) * RATE);
    const line = new Float32Array(size);
    let damp = 0;
    for (let i = 0; i < TOTAL; i++) {
      const heard = line[i % size];
      damp += 0.35 * (heard - damp);
      line[i % size] = input[i] + damp * back;
      out[i] += heard * 0.2;
    }
  }
  for (const ms of [5, 1.7]) {
    const size = Math.round(((ms + spread / 10) / 1000) * RATE);
    const line = new Float32Array(size);
    for (let i = 0; i < TOTAL; i++) {
      const held = line[i % size];
      const fed = out[i] + held * 0.6;
      out[i] = held - fed * 0.6;
      line[i % size] = fed;
    }
  }
  return out;
}

const rooms = [hall(wet[0], 0), hall(wet[1], 1.3)];
const from = Math.round(LOOP * RATE);
const length = TOTAL - from;
const pcm = Buffer.alloc(length * 4);
let peak = 0;
for (let i = 0; i < length; i++) {
  for (const side of [0, 1]) {
    const mixed = Math.tanh((dry[side][from + i] + rooms[side][from + i] * 0.55) * 1.25);
    peak = Math.max(peak, Math.abs(mixed));
    pcm.writeInt16LE(Math.round(mixed * 0.92 * 32767), (i * 2 + side) * 2);
  }
}

const out = new URL("../../public/audio/charge.mp3", import.meta.url).pathname;
mkdirSync(new URL("../../public/audio/", import.meta.url), { recursive: true });
execFileSync(
  "ffmpeg",
  ["-y", "-v", "error", "-f", "s16le", "-ar", `${RATE}`, "-ac", "2", "-i", "-", "-b:a", "128k", out],
  { input: pcm },
);
console.log(`charge.mp3: loops every ${LOOP.toFixed(4)} s, peak ${peak.toFixed(2)}`);
