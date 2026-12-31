/** Beats of the scale she lifts in her own gesture, in its seconds. */
export interface HandScaleBeats {
  /** It appears in her fist. */
  outSeconds: number;
  /** It starts weighing, one pan sinking and then the other. */
  weighSeconds: number;
  /** Its pans have come level. */
  levelSeconds: number;
  /** It's gone from her hand. */
  awaySeconds: number;
}

/** How far the beam tips at most (radians), and how many times it changes its mind before it settles. */
const TIP = 0.38;
const SWINGS = 1.75;
const GROW_SECONDS = 0.3;

/** The scale `seconds` into the gesture: how big it is (0 when out of sight), how its beam tips and how it shines. */
export function scaleAt(beats: HandScaleBeats, seconds: number): { grown: number; tip: number; shine: number } {
  const { outSeconds, weighSeconds, levelSeconds, awaySeconds } = beats;
  const grown = Math.max(0, Math.min(1, (seconds - outSeconds) / GROW_SECONDS, (awaySeconds - seconds) / GROW_SECONDS));
  const through = Math.min(1, Math.max(0, (seconds - weighSeconds) / (levelSeconds - weighSeconds)));
  const tip = TIP * Math.sin(through * SWINGS * 2 * Math.PI) * (1 - through);
  const since = seconds - levelSeconds;
  return { grown, tip, shine: since < 0 ? 0 : Math.max(0, 1 - since) ** 2 };
}
