/** The blown kiss, in seconds from her gesture: the playback, the effect and the banner all read these. */
export const KISS = {
  /** Her hand leaves her lips: the heart sets off. */
  release: 1.25,
  /** The heart's flight to their chest. */
  flight: 0.6,
  /** The hearts rising off them once it lands. */
  burst: 2.6,
  /** How long the camera stays on them after it lands. */
  watched: 1.9,
} as const;

/** When the heart reaches them, in milliseconds. */
export const KISS_LANDS_MS = (KISS.release + KISS.flight) * 1000;

/** Her finger wagged "no" at a charmed attacker (the refuse clip). */
export const REFUSAL_SECONDS = 2.7;
