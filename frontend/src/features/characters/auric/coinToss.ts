/** Beats of the coin he tosses in his own gesture, in its seconds. */
export interface CoinBeats {
  /** It lies on his thumb. */
  readySeconds: number;
  /** It's flicked up. */
  flickSeconds: number;
  /** He snatches it out of the air. */
  catchSeconds: number;
  /** His hand opens on it, and closes again. */
  showSeconds: number;
  hideSeconds: number;
}

/** `way`: how far through its flight (0 to 1); `grown`: its size, popping in and out of his closed hand. */
export type CoinPlace = { kind: "thumb" | "palm"; grown: number } | { kind: "air"; way: number; grown: number };

const POP_SECONDS = 0.15;

/** Where the coin is `seconds` into the gesture, or null while his hand hides it. */
export function coinAt(beats: CoinBeats, seconds: number): CoinPlace | null {
  const { readySeconds, flickSeconds, catchSeconds, showSeconds, hideSeconds } = beats;
  if (seconds < readySeconds || seconds >= hideSeconds) return null;
  if (seconds < flickSeconds) return { kind: "thumb", grown: Math.min(1, (seconds - readySeconds) / POP_SECONDS) };
  if (seconds < catchSeconds)
    return { kind: "air", way: (seconds - flickSeconds) / (catchSeconds - flickSeconds), grown: 1 };
  if (seconds < showSeconds) return null;
  return {
    kind: "palm",
    grown: Math.min(1, (seconds - showSeconds) / POP_SECONDS, (hideSeconds - seconds) / POP_SECONDS),
  };
}

const GLINT_SECONDS = 0.35;

/** How brightly it flashes: at the top of its flight and as his hand opens on it. */
export function coinGlint({ flickSeconds, catchSeconds, showSeconds }: CoinBeats, seconds: number): number {
  const top = (flickSeconds + catchSeconds) / 2;
  const near = Math.min(Math.abs(seconds - top), Math.abs(seconds - showSeconds - GLINT_SECONDS));
  return Math.max(0, 1 - near / GLINT_SECONDS) ** 2;
}
