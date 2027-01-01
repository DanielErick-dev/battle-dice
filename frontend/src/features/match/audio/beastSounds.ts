/** Morwen's beasts, doll and moon, made from tones and noise like the rest (see soundEffects.ts). */
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import type { Synth } from "@/features/shared/audio/synth";
import { BEAST_MS, FLEE_CROUCH_SECONDS, FLEE_HOPS } from "@/features/characters/morwen/beastTiming";
import type { BeastActView } from "../model/matchView";

type Sound = (synth: Synth, at: number) => void;

/** Everything of hers with a sound of its own, besides what each beast does. */
export type MorwenSound = "pins" | "charred" | "moon" | "shift";

/** A throaty rattle: a low sawtooth chopped into quick beats, each a little off the last. */
function growl(synth: Synth, at: number, seconds: number, pitch: number, volume: number): void {
  const beats = Math.round(seconds * 24);
  for (let beat = 0; beat < beats; beat++) {
    const swell = Math.sin((Math.PI * (beat + 0.5)) / beats);
    const wobble = 1 + ((beat * 7) % 5) * 0.025;
    const start = at + (beat * seconds) / beats;
    synth.tone(start, 0.075, pitch * wobble, pitch * 0.86 * wobble, "sawtooth", volume * swell, { lowpass: 620 });
    synth.noiseBurst(start, 0.05, 420 + (beat % 3) * 90, volume * 0.5 * swell);
  }
}

/** Up to a held note that wavers and falls away, with a breath of air over it. */
function howl(synth: Synth, at: number, pitch: number, volume: number): void {
  synth.tone(at, 0.5, pitch * 0.55, pitch, "triangle", volume, { attack: 0.16 });
  synth.tone(at + 0.42, 1.1, pitch, pitch * 0.94, "triangle", volume, { attack: 0.12, detune: 6 });
  synth.tone(at + 0.42, 1.1, pitch * 1.006, pitch * 0.93, "sine", volume * 0.8, { attack: 0.12 });
  synth.tone(at + 1.4, 0.7, pitch * 0.94, pitch * 0.6, "triangle", volume * 0.7, { attack: 0.08 });
  synth.noiseSweep(at + 0.2, 1.5, 700, 1100, volume * 0.25, 5);
}

function bite(synth: Synth, at: number): void {
  synth.noiseBurst(at, 0.05, 3200, 0.5);
  synth.noiseBurst(at + 0.025, 0.09, 900, 0.5);
  synth.tone(at, 0.14, 150, 55, "square", 0.3, { lowpass: 700 });
}

/** Many little feet: dry ticks, quicker and slower. */
function scuttle(synth: Synth, at: number, seconds: number): void {
  for (let time = 0, step = 0; time < seconds; step++) {
    synth.noiseBurst(at + time, 0.014, 2600 + ((step * 5) % 7) * 420, 0.13);
    time += 0.028 + ((step * 3) % 4) * 0.013;
  }
}

/** Air squeezed through a wet throat. */
function hiss(synth: Synth, at: number, seconds: number): void {
  synth.noiseSweep(at, seconds, 3800, 6800, 0.2, 2);
  synth.noiseSweep(at, seconds * 0.8, 1400, 2200, 0.1, 4);
}

function croak(synth: Synth, at: number, pitch: number, volume: number): void {
  for (let pulse = 0; pulse < 11; pulse++)
    synth.tone(at + pulse * 0.032, 0.04, pitch * (1 + pulse * 0.02), pitch * 0.7, "square", volume, { lowpass: 760 });
}

/** Something big going down (or coming up) a throat. */
function gulp(synth: Synth, at: number, up = false): void {
  synth.tone(at, 0.2, up ? 90 : 320, up ? 380 : 70, "sine", 0.5);
  synth.noiseSweep(at, 0.16, 500, 1100, 0.25, 3);
}

const quiet: Sound = () => undefined;
const LUNGE = BEAST_MS.lunge / 1000;

const FIST = (BEAST_MS.runUp + BEAST_MS.lunge) / 1000;

/** A dog's cry: up, then a long fall. */
function whimper(synth: Synth, at: number, pitch: number, volume: number): void {
  synth.tone(at, 0.1, pitch * 0.8, pitch, "triangle", volume, { attack: 0.03 });
  synth.tone(at + 0.08, 0.34, pitch, pitch * 0.62, "triangle", volume, { attack: 0.02, detune: 8 });
  synth.tone(at + 0.08, 0.34, pitch * 2.01, pitch * 1.25, "sine", volume * 0.35, { attack: 0.02 });
}

const BEAST_SOUNDS: Record<BeastKind, Partial<Record<BeastActView["act"], Sound>>> = {
  wolf: {
    arrive: (synth, at) => {
      synth.noiseSweep(at, 0.7, 200, 1500, 0.35);
      growl(synth, at + 0.7, 0.8, 74, 0.22);
    },
    attack: (synth, at) => {
      growl(synth, at, LUNGE * 0.75, 82, 0.26);
      bite(synth, at + LUNGE - 0.03);
      growl(synth, at + LUNGE + 0.1, 0.95, 68, 0.24);
    },
    recoil: (synth, at) => {
      growl(synth, at, LUNGE * 0.75, 82, 0.24);
      synth.tone(at + LUNGE, 0.6, 880, 620, "sine", 0.22);
      synth.tone(at + LUNGE + 0.1, 0.32, 620, 380, "triangle", 0.2);
    },
    // The run, the fist, the ground, and the whimpering until it is back on its feet.
    punched: (synth, at) => {
      growl(synth, at + 0.1, FIST * 0.85, 84, 0.26);
      synth.noiseSweep(at + FIST - 0.3, 0.32, 300, 1900, 0.35);
      synth.tone(at + FIST, 0.5, 120, 30, "sine", 0.85);
      synth.noiseBurst(at + FIST, 0.22, 520, 0.7);
      whimper(synth, at + FIST + 0.05, 980, 0.3);
      synth.tone(at + FIST + 0.7, 0.3, 80, 34, "sine", 0.5);
      synth.noiseBurst(at + FIST + 0.7, 0.25, 340, 0.4);
      [1.15, 1.6, 2.1].forEach((after, index) =>
        whimper(synth, at + FIST + after, 760 - index * 70, 0.2 - index * 0.04),
      );
    },
    love: (synth, at) => {
      [0, 0.22, 0.4].forEach((beat, index) =>
        synth.tone(at + beat, 0.17, 430 + index * 60, 620 + index * 40, "triangle", 0.12, { attack: 0.05 }),
      );
    },
    howl: (synth, at) => howl(synth, at, 392, 0.24),
    leave: (synth, at) => {
      growl(synth, at, 0.4, 70, 0.14);
      synth.noiseSweep(at + 0.35, 0.7, 1500, 200, 0.3);
    },
  },
  spider: {
    arrive: (synth, at) => {
      synth.tone(at, 1.4, 900, 240, "sine", 0.05, { attack: 0.2 });
      scuttle(synth, at + 0.4, 1.4);
      hiss(synth, at + 1.5, 0.6);
    },
    attack: (synth, at) => {
      hiss(synth, at, 0.7);
      synth.tone(at + 0.5, 0.5, 190, 70, "sawtooth", 0.18, { lowpass: 900 });
      synth.noiseSweep(at + 0.9, 0.6, 500, 2600, 0.25);
    },
    // The thread snapping taut.
    pull: (synth, at) => {
      synth.tone(at, 0.5, 620, 590, "triangle", 0.2);
      synth.tone(at, 0.5, 927, 880, "sine", 0.08);
      scuttle(synth, at + 0.1, 0.5);
    },
    howl: (synth, at) => hiss(synth, at, 1),
    leave: (synth, at) => {
      scuttle(synth, at, 0.4);
      synth.tone(at + 0.2, 0.9, 240, 1100, "sine", 0.05);
    },
  },
  frog: {
    arrive: (synth, at) => {
      synth.noiseSweep(at, 0.55, 1800, 300, 0.2);
      synth.tone(at + 0.6, 0.35, 90, 34, "sine", 0.7);
      synth.noiseBurst(at + 0.6, 0.2, 380, 0.45);
      croak(synth, at + 1.2, 92, 0.2);
    },
    attack: (synth, at) => {
      bite(synth, at + 0.2);
      gulp(synth, at + 0.65);
      croak(synth, at + 1.15, 80, 0.16);
    },
    tongue: (synth, at) => {
      synth.noiseSweep(at + 0.1, 0.3, 700, 4200, 0.3);
      synth.tone(at + 0.42, 0.12, 240, 120, "square", 0.22, { lowpass: 1100 });
    },
    spit: (synth, at) => {
      croak(synth, at, 66, 0.2);
      croak(synth, at + 0.4, 74, 0.22);
      gulp(synth, at + 0.76, true);
      synth.noiseSweep(at + 0.8, 0.8, 400, 2400, 0.35);
    },
    love: (synth, at) => croak(synth, at, 128, 0.14),
    howl: (synth, at) => croak(synth, at, 84, 0.24),
    leave: (synth, at) => {
      croak(synth, at, 90, 0.14);
      synth.noiseSweep(at + 0.35, 0.6, 300, 1800, 0.25);
    },
    // Fire whooshing up under it, then a croak pitched into a cry.
    ignite: (synth, at) => {
      synth.noiseSweep(at, 0.5, 200, 2400, 0.4);
      synth.tone(at, 0.8, 70, 38, "sine", 0.4);
      croak(synth, at + 0.3, 150, 0.26);
      croak(synth, at + 0.72, 172, 0.22);
    },
    flee: (synth, at) => {
      const hop = (BEAST_MS.flee / 1000 - FLEE_CROUCH_SECONDS) / FLEE_HOPS;
      for (let index = 0; index < FLEE_HOPS; index++) {
        const off = at + FLEE_CROUCH_SECONDS + index * hop;
        croak(synth, off, 150 + index * 9, 0.13);
        synth.noiseSweep(off, hop * 0.8, 500, 1500, 0.14);
        synth.tone(off + hop * 0.95, 0.2, 84, 36, "sine", 0.5);
      }
    },
    // The flames sucked off it with a hiss, and a deep sigh of relief.
    douse: (synth, at) => {
      synth.noiseSweep(at, 0.55, 3200, 260, 0.34);
      synth.noiseBurst(at + 0.55, 0.7, 5200, 0.16);
      croak(synth, at + 1.0, 78, 0.16);
    },
    ash: (synth, at) => {
      synth.noiseSweep(at, 1.1, 260, 1900, 0.34);
      croak(synth, at + 0.15, 120, 0.2);
      croak(synth, at + 0.6, 70, 0.12);
      synth.noiseSweep(at + 1.1, 0.9, 1800, 160, 0.22);
    },
  },
};

const MORWEN_SOUNDS: Record<MorwenSound, Sound> = {
  pins: (synth, at) => {
    synth.tone(at, 1.9, 61, 55, "sawtooth", 0.14, { lowpass: 300, attack: 0.4 });
    [0.6, 0.88, 1.16].forEach((beat, index) => {
      synth.noiseBurst(at + beat, 0.03, 5200, 0.35);
      synth.tone(at + beat, 0.3, 1480 - index * 190, 1320 - index * 190, "sine", 0.12);
      synth.tone(at + beat, 0.12, 130, 60, "sine", 0.4);
    });
  },
  charred: (synth, at) => {
    synth.tone(at, 1.2, 61, 55, "sawtooth", 0.14, { lowpass: 300, attack: 0.4 });
    synth.tone(at + 1.2, 0.6, 880, 660, "sine", 0.2);
    synth.noiseSweep(at + 1.2, 0.7, 2600, 500, 0.25);
  },
  moon: (synth, at) => {
    [55, 65.4, 82.4].forEach((pitch) =>
      synth.tone(at, 2.6, pitch, pitch, "sawtooth", 0.12, { lowpass: 520, attack: 1.2 }),
    );
    synth.tone(at + 0.9, 1.7, 440, 415.3, "sine", 0.07, { attack: 0.6 });
    howl(synth, at + 0.9, 311, 0.09);
  },
  shift: (synth, at) => {
    synth.noiseSweep(at, 0.7, 300, 2200, 0.3);
    growl(synth, at + 0.15, 0.7, 96, 0.2);
  },
};

export function beastSound(kind: BeastKind, act: BeastActView["act"]): Sound {
  return BEAST_SOUNDS[kind][act] ?? quiet;
}

export function morwenSound(sound: MorwenSound): Sound {
  return MORWEN_SOUNDS[sound];
}
