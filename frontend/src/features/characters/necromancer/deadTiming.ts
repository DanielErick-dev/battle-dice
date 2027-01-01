/** Milliseconds each beat of the Necromancer's magic holds the match for; the 3D dead act within them. */
export const DEAD_MS = {
  /** The camera reaching whoever it's about. */
  look: 500,
  /** A soul tearing loose of whoever fell. */
  soul: 900,
  /** Bones flying together out of the soil, at his feet and then all over the map. */
  rise: 2100,
  riseAfar: 2300,
  /** A tile of their walk, and of their run in the Night of the Dead. */
  step: 560,
  rush: 210,
  /** The dice spinning over both heads until they stop, then the blow. */
  duel: 1900,
  blow: 1000,
  crumble: 1300,
  /** The green breath on its way from one to the other. */
  plague: 1500,
  /** His body falling apart, then another one getting up. */
  fall: 1500,
  wake: 2100,
  /** Hands breaking out of the road round each rival, and the whole drag at most. */
  hands: 1300,
  drag: 2600,
  dragStep: 300,
  /** Three skeletons torn into one giant, and the giant falling apart. */
  merge: 1400,
  colossus: 3000,
  colossusFall: 2000,
  night: 3200,
  dawn: 1500,
} as const;

/** Seconds into a duel its dice stop, and the blow lands: the loser's turn to be hit. */
export const DICE_STOP = 1.25;
export const DUEL_BLOW = DEAD_MS.duel / 1000 + 0.4;
/** The skeleton's claw comes down this far into its attack clip. */
const CLAW_LANDS = 0.45;

/** What the skeleton of a duel does `age` seconds into it; `won` is its rival's luck, not its own. */
export function duelClip(age: number, won: boolean): "attack" | "crumble" | "wait" {
  if (won) return age >= DUEL_BLOW ? "crumble" : "wait";
  return age >= DUEL_BLOW - CLAW_LANDS ? "attack" : "wait";
}

/** Seconds a skeleton called into the Colossus takes to fall apart before its bones fly to him. */
export const MERGE_LIFT = 0.45;
/** Seconds into the Colossus's rise he is picked up, and how long it takes to sit him on its shoulder. */
export const LIFTED_AT = 1.15;
export const LIFT_SECONDS = 0.75;
