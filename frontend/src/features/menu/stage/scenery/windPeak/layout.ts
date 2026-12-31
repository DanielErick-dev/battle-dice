/** Side limit for what drifts: the canvas bleeds past the stage's box and would spill over the page. */
export const HALF_WIDTH = 0.8;

/** The dais on the summit, in stage units (he stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 0.92, lower: 1.04, step: 0.07 };
/** The summit's ground, and how far out it reaches before the cliffs. */
export const GROUND = -0.13;
export const SUMMIT = 1.62;

/** Each element's corner of the summit. */
export const POOL = { x: -0.88, z: 1.0, radius: 0.31 };
export const VOLCANO = { x: -1.12, z: -0.8, height: 0.78, base: 0.52 };
export const COLUMNS = { x: 1.24, z: 0.42 };
export const WHIRL = { x: 1.05, z: -0.85, height: 1.5, radius: 0.4 };
