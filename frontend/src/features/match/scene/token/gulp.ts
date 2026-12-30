/** Swallowed by Morwen's frog: the figure is dragged head first into the open mouth, and later thrown back out of it. */
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { FROG_BITE_SECONDS } from "@/features/characters/morwen/beastTiming";
import { easeInOut } from "./motion";

/** What the view shows: going in, or already inside; null outside. */
export interface GulpSignal {
  phase: "in" | "held";
  /** The middle of the frog's open mouth. */
  mouth: Vec3;
}

export interface Gulp {
  stage: "entering" | "inside" | "leaving";
  since: number;
  /** From the figure's own spot to the mouth, as last seen. */
  way: Vec3;
}

interface GulpStep {
  gulp: Gulp | null;
  /** Added to where the body stands. */
  offset: Vec3;
  /** Tipped forward, head first (radians). */
  pitch: number;
  /** 1 all out, 0 all swallowed. */
  through: number;
}

/** Feet dug in for a moment before they're off the ground. */
const HELD_BACK = 0.2;
const OUT_SECONDS = 0.45;
const HEAD_FIRST = 1.35;
const ARC = 0.55;
/** How small they are as the jaws close: most of the body is down the throat by then. */
const SWALLOWED_SIZE = 0.3;
const OUTSIDE = { offset: [0, 0, 0] as Vec3, pitch: 0, through: 1 };

/** Steps the gulp by the clock; `at` is where the figure's token stands. */
export function stepGulp(gulp: Gulp | null, signal: GulpSignal | null, at: Vec3, now: number): GulpStep {
  if (signal) {
    const way: Vec3 = [signal.mouth[0] - at[0], signal.mouth[1] - at[1], signal.mouth[2] - at[2]];
    if (signal.phase === "held") gulp = { stage: "inside", since: gulp?.since ?? now, way };
    else if (!gulp || gulp.stage === "leaving") gulp = { stage: "entering", since: now, way };
    else gulp = { ...gulp, way };
  } else if (gulp && gulp.stage !== "leaving") gulp = { stage: "leaving", since: now, way: gulp.way };
  if (!gulp) return { gulp: null, ...OUTSIDE };

  const elapsed = now - gulp.since;
  switch (gulp.stage) {
    case "entering": {
      const t = Math.min(1, elapsed / FROG_BITE_SECONDS);
      if (t >= 1) return { gulp, offset: gulp.way, pitch: HEAD_FIRST, through: 0 };
      const flown = Math.max(0, (t - HELD_BACK) / (1 - HELD_BACK)) ** 2;
      return {
        gulp,
        offset: along(gulp.way, flown, Math.sin(Math.PI * flown) * ARC),
        pitch: HEAD_FIRST * Math.min(1, flown * 1.8),
        through: 1 - (1 - SWALLOWED_SIZE) * Math.max(0, (flown - 0.35) / 0.65),
      };
    }
    case "inside":
      return { gulp, offset: gulp.way, pitch: HEAD_FIRST, through: 0 };
    case "leaving": {
      const out = Math.min(1, elapsed / OUT_SECONDS);
      if (out >= 1) return { gulp: null, ...OUTSIDE };
      const left = 1 - easeInOut(out);
      return {
        gulp,
        offset: along(gulp.way, left, 0),
        pitch: HEAD_FIRST * left,
        through: SWALLOWED_SIZE + (1 - SWALLOWED_SIZE) * Math.min(1, out * 1.6),
      };
    }
  }
}

function along([x, y, z]: Vec3, share: number, lift: number): Vec3 {
  return [x * share, y * share + lift, z * share];
}
