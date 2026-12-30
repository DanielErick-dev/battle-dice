/** Milliseconds each beat of Morwen's magic holds the match for; the 3D beasts act within them (see BeastFigure). */
export const BEAST_MS = {
  /** The camera reaching whoever it's about. */
  look: 500,
  /** Out of the portal, off the thread or out of the mud. */
  arrive: 2200,
  /** The wolf's: it leaps out, howls and is off after its prey. */
  wolfArrive: 3300,
  /** From the seat beside the road to the teeth (or the pull) landing. */
  lunge: 1100,
  dragStep: 300,
  /** The wolf's drag: a heavy body, a tug at a time. */
  haulStep: 460,
  tongue: 550,
  tongueStep: 110,
  /** The mouth closing over them, then the swallow going down. */
  gulp: 900,
  digest: 900,
  /** The belly heaving before they fly out. */
  spit: 800,
  spitStep: 120,
  leave: 1200,
  /** The wolf letting go and its prey getting back up. */
  rise: 1300,
  /** The needles going into the doll. */
  pins: 2000,
  shift: 1500,
  leap: 1100,
  moon: 2600,
} as const;

/** Its prey still for this long, the wolf's drag is over and it lets go. */
export const LET_GO_SECONDS = 0.45;
/** How high the wolf holds the leg it drags them by. */
export const JAWS_HEIGHT = 0.62;
/** A heave of the wolf's haul clip (two to a cycle). */
const HEAVE_SECONDS = 0.35;
const HEAVE = 0.16;

/** How far a heave has pulled wolf and prey ahead of their even pace, `seconds` after the bite. */
export function tugAt(seconds: number): number {
  const phase = ((seconds / HEAVE_SECONDS) % 1) * Math.PI * 2;
  return HEAVE * (Math.sin(phase) + 0.3 * Math.sin(phase * 2));
}

/** From the frog moving to its jaws shutting over them (within `gulp`). */
export const FROG_BITE_SECONDS = 0.62;
