/** Her hollow, in stage units (she stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.2, lower: 1.42, step: 0.1 };

/** The dead tree, over her right shoulder. */
export const TREE = { x: -0.72, z: -0.82 };

export const CAULDRON = { x: 0.86, z: 0.12, size: 1.9 };

/** Her three beasts; `scale` is of their models. */
export const WOLF = { x: 0.8, z: -0.62, turn: -0.35, scale: 0.235 };
export const FROG = { x: -0.92, z: 0.2, turn: 0.75, scale: 0.155 };
/** The spider clings under the bough (`branch`) at `from` and comes down to `to`. */
export const SPIDER = { x: 0.5, z: -0.71, from: 1.72, to: 1.28, branch: 2.07, turn: 0.1, scale: 0.17 };

/** The moon behind it all: where it waits, and where it has risen to. */
export const MOON = { x: 0.12, z: -1.75, low: 0.55, high: 1.62, radius: 0.78 };

export const MUSHROOMS = [
  { x: -0.62, z: -0.35, cap: 0.06, height: 0.11, lean: 0.15 },
  { x: -0.53, z: -0.3, cap: 0.036, height: 0.07, lean: -0.2 },
  { x: -0.7, z: -0.25, cap: 0.027, height: 0.05, lean: 0.3 },
  { x: 0.3, z: -0.92, cap: 0.05, height: 0.1, lean: -0.1 },
  { x: 0.4, z: -0.96, cap: 0.032, height: 0.06, lean: 0.25 },
  { x: 1.02, z: -0.3, cap: 0.045, height: 0.08, lean: -0.15 },
  { x: 1.09, z: -0.22, cap: 0.028, height: 0.05, lean: 0.2 },
  { x: -0.66, z: 0.62, cap: 0.04, height: 0.07, lean: 0.1 },
  { x: -0.58, z: 0.68, cap: 0.026, height: 0.045, lean: -0.25 },
  { x: 0.62, z: 0.66, cap: 0.034, height: 0.06, lean: 0.15 },
];

/** A faint glow over each clump of mushrooms. */
export const SPORE_GLOWS = [
  { x: -0.61, z: -0.3, size: 0.4 },
  { x: 0.34, z: -0.94, size: 0.34 },
  { x: 1.05, z: -0.26, size: 0.3 },
  { x: -0.62, z: 0.65, size: 0.28 },
];
