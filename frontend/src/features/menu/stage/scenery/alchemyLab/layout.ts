/** The cauldron at her right (stage units: she stands 1.7 tall at the origin, on y = 0). */
export const CAULDRON = { x: 0.95, z: -0.3, turn: -0.6, height: 0.62 };

/** The brew's level in it. */
export const BREW_Y = CAULDRON.height * 0.8;

/** The ring the serpent closes behind her. */
export const RING = { x: 0, y: 1.14, z: -0.36, radius: 0.95 };

/** Glowing mushrooms sprouting between the stones. */
export const GLOWCAPS = [
  { x: -1.12, z: -0.38, height: 0.3, turn: 0.4 },
  { x: 0.98, z: 0.42, height: 0.24, turn: 2.1 },
  { x: 0.42, z: -0.98, height: 0.34, turn: 1.2 },
  { x: -0.5, z: 0.98, height: 0.17, turn: 3.6 },
];
