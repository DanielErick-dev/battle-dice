/** The Necromancer's dead, made from tones and noise like the rest (see soundEffects.ts). */
import type { Synth } from "@/features/shared/audio/synth";
import { DEAD_MS, DICE_STOP, DUEL_BLOW } from "@/features/characters/necromancer/deadTiming";

type Sound = (synth: Synth, at: number) => void;

export type DeadSound =
  | "soul"
  | "rise"
  | "duelWon"
  | "duelLost"
  | "crumble"
  | "merge"
  | "plague"
  | "fall"
  | "wake"
  | "hands"
  | "colossus"
  | "colossusFall"
  | "night"
  | "dawn";

/** Dry bones knocking together: `count` hollow clicks over `seconds`, closer together as they go (or further apart). */
function rattle(synth: Synth, at: number, seconds: number, count: number, volume: number, gathering = true): void {
  for (let bone = 0; bone < count; bone++) {
    const share = bone / count;
    const start = at + seconds * (gathering ? 1 - (1 - share) ** 1.7 : share ** 1.7);
    const pitch = 420 + ((bone * 7) % 11) * 95;
    synth.tone(start, 0.05, pitch, pitch * 0.7, "triangle", volume * (0.6 + ((bone * 3) % 5) * 0.1));
    synth.noiseBurst(start, 0.018, 2100 + ((bone * 5) % 7) * 320, volume * 0.8);
  }
}

/** A far cry that bends up, wavers and dies away. */
function wail(synth: Synth, at: number, pitch: number, seconds: number, volume: number): void {
  synth.tone(at, seconds * 0.45, pitch * 0.7, pitch, "sine", volume, { attack: seconds * 0.15 });
  synth.tone(at + seconds * 0.35, seconds * 0.65, pitch, pitch * 0.55, "sine", volume, { attack: 0.08, detune: 9 });
  synth.tone(at + seconds * 0.1, seconds * 0.8, pitch * 1.5, pitch * 0.85, "triangle", volume * 0.3, { attack: 0.2 });
  synth.noiseSweep(at, seconds, 900, 420, volume * 0.5, 6);
}

/** Earth breaking open. */
function ground(synth: Synth, at: number, volume: number): void {
  synth.tone(at, 0.5, 96, 34, "sine", volume);
  synth.noiseBurst(at, 0.3, 320, volume * 0.8);
  synth.noiseSweep(at + 0.05, 0.6, 900, 180, volume * 0.5);
}

const SOUNDS: Record<DeadSound, Sound> = {
  soul: (synth, at) => wail(synth, at, 740, DEAD_MS.soul / 1000, 0.13),
  rise: (synth, at) => {
    ground(synth, at, 0.5);
    rattle(synth, at + 0.2, 1.35, 26, 0.17);
    synth.tone(at + 1.6, 0.3, 190, 120, "square", 0.1, { lowpass: 700 });
  },
  duelWon: (synth, at) => {
    whirr(synth, at);
    synth.noiseSweep(at + DUEL_BLOW - 0.2, 0.2, 500, 2200, 0.25);
    synth.tone(at + DUEL_BLOW, 0.22, 150, 48, "sine", 0.7);
    synth.noiseBurst(at + DUEL_BLOW, 0.12, 1500, 0.55);
    rattle(synth, at + DUEL_BLOW, 0.9, 20, 0.2, false);
  },
  duelLost: (synth, at) => {
    whirr(synth, at);
    synth.noiseSweep(at + DUEL_BLOW - 0.15, 0.3, 900, 5200, 0.35);
    synth.noiseBurst(at + DUEL_BLOW, 0.1, 2600, 0.5);
    synth.tone(at + DUEL_BLOW, 0.3, 210, 62, "sawtooth", 0.28, { lowpass: 900 });
  },
  crumble: (synth, at) => rattle(synth, at, 1, 18, 0.15, false),
  merge: (synth, at) => {
    rattle(synth, at, 0.5, 20, 0.16, false);
    synth.noiseSweep(at + 0.4, 1, 260, 2600, 0.3);
    synth.tone(at + 0.4, 1, 60, 140, "sawtooth", 0.16, { lowpass: 500, attack: 0.3 });
  },
  plague: (synth, at) => {
    synth.noiseSweep(at, 1.2, 420, 1500, 0.4, 1.5);
    synth.tone(at, 1.2, 92, 61, "sawtooth", 0.16, { lowpass: 360, attack: 0.2 });
    // Flies.
    [0.3, 0.62, 0.9].forEach((after, index) =>
      synth.tone(at + after, 0.45, 196 + index * 21, 214 + index * 17, "sawtooth", 0.05, {
        lowpass: 1500,
        attack: 0.1,
      }),
    );
  },
  fall: (synth, at) => {
    rattle(synth, at, 0.8, 24, 0.19, false);
    wail(synth, at + 0.4, 560, 1.1, 0.12);
  },
  wake: (synth, at) => {
    ground(synth, at + 0.85, 0.65);
    rattle(synth, at + 0.9, 0.7, 14, 0.15);
    synth.noiseSweep(at + 1.2, 0.8, 300, 1300, 0.22, 3);
  },
  hands: (synth, at) => {
    [0, 0.09, 0.18].forEach((after) => ground(synth, at + after, 0.42));
    rattle(synth, at + 0.5, 0.25, 9, 0.2);
    synth.noiseSweep(at + 1.2, 1.2, 240, 620, 0.35);
  },
  colossus: (synth, at) => {
    ground(synth, at, 0.8);
    rattle(synth, at + 0.1, 1.6, 44, 0.19);
    synth.tone(at + 1.7, 0.5, 70, 30, "sine", 0.9);
    // The roar once it stands.
    for (const [pitch, detune] of [
      [88, 0],
      [91, 24],
      [176, -18],
    ] as const)
      synth.tone(at + 1.95, 1.1, pitch * 1.15, pitch * 0.62, "sawtooth", 0.24, { lowpass: 950, attack: 0.1, detune });
    synth.noiseSweep(at + 1.95, 1.1, 300, 1300, 0.4, 0.8);
  },
  colossusFall: (synth, at) => {
    rattle(synth, at, 1.5, 40, 0.2, false);
    [0.35, 0.6, 0.95].forEach((after, index) => ground(synth, at + after, 0.7 - index * 0.15));
  },
  night: (synth, at) => {
    // A cracked bell, and everyone under the ground answering it.
    for (const [ratio, volume] of [
      [1, 0.3],
      [2.02, 0.14],
      [2.74, 0.12],
      [4.1, 0.05],
    ] as const)
      synth.tone(at, 2.6, 98 * ratio, 97 * ratio, "sine", volume);
    synth.noiseSweep(at + 0.15, 2.4, 160, 1900, 0.4, 0.7);
    [466, 554, 698, 392].forEach((pitch, index) => wail(synth, at + 0.5 + index * 0.33, pitch, 1.5, 0.07));
  },
  dawn: (synth, at) => {
    wail(synth, at, 392, 1.3, 0.08);
    synth.noiseSweep(at, 1.4, 1500, 200, 0.22);
  },
};

/** Two dice whirring over their heads until both stop. */
function whirr(synth: Synth, at: number): void {
  for (let tick = 0; tick < 13; tick++) {
    const start = at + DICE_STOP * (tick / 13) ** 1.5 * 0.96;
    synth.noiseBurst(start, 0.016, 2800 + (tick % 3) * 500, 0.16);
  }
  synth.tone(at + DICE_STOP, 0.14, 330, 220, "triangle", 0.3);
  synth.tone(at + DICE_STOP + 0.06, 0.16, 196, 130, "triangle", 0.3);
}

export function deadSound(sound: DeadSound): Sound {
  return SOUNDS[sound];
}
