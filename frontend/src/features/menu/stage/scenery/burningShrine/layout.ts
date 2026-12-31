/** Her shrine, in stage units (she stands 1.7 tall at its middle, on y = 0). */
export const WATER = { radius: 1.22, lower: 1.44, step: 0.1 };

/** The torii behind her: how far apart its posts stand, and the heights of its tie beam and lintel. */
export const TORII = { z: -0.86, x: 0.86, post: 0.075, tie: 1.62, lintel: 1.9, reach: 1.3 };

/** The eye in the sky beyond it. */
export const EYE = { y: 1.42, z: -1.7, radius: 0.92 };

/** Where her crows sit, on the lintel, the tie beam and the ground, and which way each looks. */
export const PERCHES = [
  { x: -1.08, y: 2.135, z: -0.86, turn: 0.5 },
  { x: -0.62, y: 2.07, z: -0.86, turn: -0.4 },
  { x: -0.42, y: 2.065, z: -0.84, turn: 0.7 },
  { x: 0.5, y: 2.065, z: -0.86, turn: 0.2 },
  { x: 1.02, y: 2.125, z: -0.85, turn: -0.7 },
  { x: -0.98, y: 1.705, z: -0.84, turn: 0.3 },
  { x: 0.6, y: 1.705, z: -0.84, turn: -0.5 },
  { x: 0.82, y: 0.04, z: 0.42, turn: -1.1 },
  { x: -0.72, y: 0.04, z: 0.56, turn: 1.3 },
] as const;

export const TREES = [
  { x: 1.02, z: -0.5, height: 0.92, turn: -0.3 },
  { x: -1.02, z: -0.52, height: 0.86, turn: 2.6 },
];

/** Tongues of her black fire round the rim: tall behind her, low at the sides, none before her. */
export const FIRES = Array.from({ length: 22 }, (_, index) => {
  const turn = Math.PI * (0.94 + (index / 21) * 1.12);
  const behind = Math.max(0, -Math.sin(turn));
  const size = 0.75 + 0.5 * ((index * 0.618) % 1);
  return {
    at: [Math.cos(turn) * 1.27, -0.06, Math.sin(turn) * 1.27] as const,
    width: 0.4 * size,
    height: (0.42 + 0.75 * behind) * size,
  };
});
