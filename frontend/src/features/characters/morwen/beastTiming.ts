/** Milliseconds each beat of Morwen's magic holds the match for; the 3D beasts act within them (see BeastFigure). */
export const BEAST_MS = {
  /** The camera reaching whoever it's about. */
  look: 500,
  /** Out of the portal, off the thread or out of the mud. */
  arrive: 2200,
  /** From the seat beside the road to the teeth (or the pull) landing. */
  lunge: 1100,
  dragStep: 300,
  tongue: 550,
  tongueStep: 110,
  /** The mouth closing over them, then the swallow going down. */
  gulp: 700,
  digest: 900,
  /** The belly heaving before they fly out. */
  spit: 800,
  spitStep: 120,
  leave: 1200,
  /** The needles going into the doll. */
  pins: 2000,
  shift: 1500,
  leap: 1100,
  moon: 2600,
} as const;
