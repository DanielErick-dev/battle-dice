/** His dais, in stage units (he stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.45, lower: 1.68, step: 0.09 };

/** The sea standing round the back of the dais: how far out, how tall, and how far round each half of it goes (radians). */
export const SEA = { radius: 1.36, height: 1.62, round: 1.72 };

/** The golden trident the sea parts to show. */
export const TRIDENT = { z: -1.42, height: 2.35 };

/** Coral grown over the edge of the dais, clear of the front. */
export const CORALS = [
  { x: -1.2, z: -0.62, height: 0.52, turn: 0.4 },
  { x: -1.36, z: -0.08, height: 0.32, turn: 2.1 },
  { x: 1.22, z: -0.58, height: 0.46, turn: 3.6 },
  { x: 1.36, z: -0.02, height: 0.36, turn: 5.2 },
  { x: -0.42, z: -1.36, height: 0.34, turn: 1.2 },
  { x: 0.46, z: -1.34, height: 0.4, turn: 4.4 },
];

/** Kelp standing among it: where, and how tall. */
export const KELP = [
  { x: -1.4, z: -0.45, height: 1.05 },
  { x: -1.28, z: -0.86, height: 1.4 },
  { x: -1.02, z: -1.06, height: 0.9 },
  { x: 1.42, z: -0.4, height: 0.95 },
  { x: 1.26, z: -0.84, height: 1.3 },
  { x: 1.0, z: -1.08, height: 1 },
  { x: -1.5, z: 0.12, height: 0.6 },
  { x: 1.5, z: 0.14, height: 0.68 },
];
