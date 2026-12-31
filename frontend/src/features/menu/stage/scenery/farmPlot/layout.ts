/** His plot, in stage units (he stands 1.7 tall at its middle, on y = 0). */

/** Where his hoe bites, in front of him. */
export const BITE = { x: -0.04, z: 0.52 };

interface Planted {
  x: number;
  z: number;
  height: number;
  turn: number;
}

/** Corn in two rows behind him. */
export const CORN: readonly Planted[] = [
  { x: -0.34, z: -0.86, height: 1.12, turn: 0.4 },
  { x: -0.08, z: -0.94, height: 1.22, turn: 2.1 },
  { x: 0.2, z: -0.92, height: 1.16, turn: 3.9 },
  { x: 0.46, z: -0.84, height: 1.24, turn: 5.2 },
  { x: 0.7, z: -0.7, height: 1.08, turn: 1.2 },
  { x: -0.2, z: -0.66, height: 1.0, turn: 5.8 },
  { x: 0.32, z: -0.64, height: 1.04, turn: 2.8 },
  { x: 0.56, z: -0.54, height: 0.94, turn: 0.1 },
];

export const SUNFLOWERS: readonly Planted[] = [
  { x: 0.93, z: -0.34, height: 1.02, turn: -0.35 },
  { x: 1.02, z: -0.06, height: 0.78, turn: -0.5 },
  { x: -0.95, z: -0.16, height: 0.92, turn: 0.45 },
  { x: -1.02, z: 0.12, height: 0.68, turn: 0.6 },
  { x: -0.62, z: -0.74, height: 1.16, turn: 0.2 },
];

/** Who lives here: where each stops to scratch about, walked from one to the next and round again. */
export const YARD = {
  rooster: { height: 0.36, stops: [{ x: 0.62, z: 0.28 }] },
  hen: {
    height: 0.31,
    stops: [
      { x: -0.55, z: 0.42 },
      { x: -0.3, z: 0.7 },
      { x: 0.22, z: 0.74 },
      { x: -0.28, z: 0.62 },
    ],
  },
  chicks: [
    {
      height: 0.115,
      stops: [
        { x: -0.4, z: 0.56 },
        { x: -0.16, z: 0.76 },
        { x: 0.36, z: 0.66 },
        { x: -0.1, z: 0.6 },
      ],
    },
    {
      height: 0.105,
      stops: [
        { x: -0.66, z: 0.56 },
        { x: -0.42, z: 0.78 },
        { x: 0.08, z: 0.8 },
        { x: -0.44, z: 0.66 },
      ],
    },
    {
      height: 0.11,
      stops: [
        { x: -0.42, z: 0.34 },
        { x: -0.3, z: 0.56 },
        { x: 0.2, z: 0.6 },
        { x: -0.26, z: 0.48 },
      ],
    },
  ],
} as const;
