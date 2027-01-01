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
  /** Fire catching a frog, its flight to another lily (the camera leaves with it once it has `bolt`ed), her spell on its way, the fire torn off it, and its end. */
  ignite: 1300,
  flee: 3000,
  bolt: 1000,
  spell: 1100,
  douse: 1700,
  ash: 2200,
  /** The wolf letting go and its prey getting back up, which costs them (the getUp clip). */
  rise: 4800,
  /** Round behind a Susanoo for a run at it, before the lunge. */
  runUp: 900,
  /** Struck out of the air: thrown, down, whimpering, up again (the wolf's thrown clip). */
  thrown: 3200,
  /** The needles going into the doll. */
  pins: 2000,
  shift: 1500,
  leap: 1100,
  moon: 2600,
} as const;

/** Its prey still for this long, the wolf's drag is over and it lets go. */
export const LET_GO_SECONDS = 0.45;
/** From the start of the Susanoo's punch to its fist landing, the blend into the clip included. */
export const PUNCH_LANDS_SECONDS = 0.74;
/** How far ahead of her its fist lands. */
export const PUNCH_REACH = 2.5;

/** Seconds of the flight spent crouched before the first hop, and how many hops take it there. */
export const FLEE_CROUCH_SECONDS = 0.35;
export const FLEE_HOPS = 4;
/** From the frog moving to its jaws shutting over them (within `gulp`). */
export const FROG_BITE_SECONDS = 0.62;
