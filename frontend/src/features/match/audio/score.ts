/** The background music as data: what sounds on each step, apart from how it's played (see music.ts). */
import type { RandomSource } from "@/game/domain/core/random";
import { cycle, itemAt } from "@/features/shared/collections/items";

export type Voice = "drone" | "pad" | "bell" | "heart" | "breath";

export interface Note {
  voice: Voice;
  /** MIDI number (0 for the unpitched heart and breath). */
  midi: number;
  /** Seconds after the step begins. */
  delay: number;
  seconds: number;
}

/** Eighth notes at a slow 56 beats a minute. */
export const STEP_SECONDS = 60 / 56 / 2;
export const STEPS_PER_CHORD = 16;
const CHORD_SECONDS = STEP_SECONDS * STEPS_PER_CHORD;

/** D Phrygian, whose flat second keeps it uneasy: Dm, E♭, Cm, Dm, B♭, Gm. */
export const PROGRESSION: readonly (readonly number[])[] = [
  [50, 53, 57],
  [51, 55, 58],
  [48, 51, 55],
  [50, 53, 57],
  [46, 50, 53],
  [43, 50, 58],
];
const DRONE = 38;
/** Chance of a bell on each step, so no two passes ever ring alike. */
const BELL_CHANCE = 0.2;

export function notesAt(step: number, random: RandomSource): Note[] {
  const inChord = step % STEPS_PER_CHORD;
  const chordIndex = Math.floor(step / STEPS_PER_CHORD);
  const chord = cycle(PROGRESSION, chordIndex);
  const notes: Note[] = [];

  if (inChord === 0) {
    // Held past the change, so each chord melts into the next.
    for (const midi of chord) notes.push({ voice: "pad", midi, delay: 0, seconds: CHORD_SECONDS * 1.5 });
    notes.push({ voice: "drone", midi: DRONE, delay: 0, seconds: CHORD_SECONDS * 1.4 });
    if (chordIndex % 3 === 2) notes.push({ voice: "breath", midi: 0, delay: 0, seconds: CHORD_SECONDS * 0.8 });
  }
  if (inChord === 0 || inChord === STEPS_PER_CHORD / 2) {
    for (const delay of [0, 0.34]) notes.push({ voice: "heart", midi: 0, delay, seconds: 0.5 });
  }
  if (inChord > 0 && random() < BELL_CHANCE) {
    const midi = itemAt(chord, Math.floor(random() * chord.length)) + (random() < 0.3 ? 36 : 24);
    notes.push({ voice: "bell", midi, delay: random() * 0.08, seconds: 3.2 });
  }
  return notes;
}
