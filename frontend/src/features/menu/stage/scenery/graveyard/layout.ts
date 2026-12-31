import { CHARACTERS } from "@/features/characters";

const { raiseSeconds, peakSeconds, releaseSeconds } = CHARACTERS.necromancer.introBones;
/** The ground wakes as his arms start rising; seconds from then until they are up, and until they come down. */
export const WAKE = raiseSeconds;
export const UP = peakSeconds - raiseSeconds;
export const DOWN = releaseSeconds - raiseSeconds;

/** Headstones, clear of the dead that climb out round him (see BoneRise). */
export const HEADSTONES = [
  { x: -1.16, z: 0.3, height: 0.3, turn: 0.75, lean: -0.1, tilt: 0.12 },
  { x: -1.08, z: -0.42, height: 0.4, turn: 0.5, lean: -0.14, tilt: 0.06 },
  { x: 0.42, z: -1.0, height: 0.44, turn: -0.15, lean: 0.07, tilt: -0.1 },
  { x: 1.06, z: -0.5, height: 0.46, turn: -0.5, lean: -0.08, tilt: 0.13 },
  { x: 1.2, z: 0.26, height: 0.28, turn: -0.8, lean: 0.13, tilt: -0.08 },
];
export const MOUNDS = [
  { x: -0.72, z: 0.46, turn: 0.55 },
  { x: 0.74, z: 0.42, turn: -0.5 },
];

/** A leaning lamp post, and how far up it its flame burns (a share of its height). */
export const LAMP = { x: 1.02, z: -0.86, height: 1.25, turn: -0.5, lean: -0.05, tilt: -0.11, flame: 0.84 };

/** The moon hung behind his head, what the tree and its crows stand black against. */
export const MOON = { x: 0.12, y: 1.72, z: -1.75, radius: 0.92 };

/** Where the dead tree stands, and its limbs: each a line of points up from its foot, its thickness there. */
export const TREE = { x: -0.62, z: -1.25 };
export const LIMBS: readonly { points: readonly (readonly [number, number, number])[]; radius: number }[] = [
  {
    points: [
      [-0.05, 0, 0],
      [0.02, 0.35, 0.02],
      [-0.06, 0.75, 0],
      [0.05, 1.12, -0.02],
      [0.12, 1.5, 0],
      [0.32, 1.9, 0],
      [0.42, 2.25, 0],
    ],
    radius: 0.105,
  },
  {
    points: [
      [-0.03, 0.85, 0],
      [-0.2, 1.15, 0.03],
      [-0.28, 1.5, 0],
      [-0.46, 1.78, 0.02],
      [-0.5, 2.05, 0],
    ],
    radius: 0.055,
  },
  {
    points: [
      [0.06, 1.2, 0],
      [0.34, 1.42, 0.02],
      [0.62, 1.5, 0],
      [0.88, 1.72, 0.02],
      [1.14, 1.76, 0],
    ],
    radius: 0.05,
  },
  {
    points: [
      [0.15, 1.6, 0],
      [0.06, 1.85, -0.02],
      [0.1, 2.1, 0],
      [0.0, 2.32, 0],
    ],
    radius: 0.034,
  },
  {
    points: [
      [-0.26, 1.46, 0],
      [-0.52, 1.52, 0.02],
      [-0.72, 1.7, 0],
    ],
    radius: 0.026,
  },
  {
    points: [
      [0.6, 1.5, 0],
      [0.74, 1.36, 0.02],
      [0.9, 1.34, 0],
    ],
    radius: 0.022,
  },
  {
    points: [
      [0.86, 1.7, 0],
      [0.92, 1.92, 0],
      [1.06, 2.08, 0],
    ],
    radius: 0.022,
  },
  {
    points: [
      [0.3, 1.86, 0],
      [0.52, 1.98, 0],
      [0.62, 2.18, 0],
    ],
    radius: 0.022,
  },
  {
    points: [
      [-0.42, 1.74, 0],
      [-0.62, 1.94, 0],
      [-0.66, 2.12, 0],
    ],
    radius: 0.02,
  },
  {
    points: [
      [0, 0.02, 0],
      [0.2, 0.05, 0.12],
      [0.36, -0.03, 0.2],
    ],
    radius: 0.05,
  },
  {
    points: [
      [-0.05, 0.02, 0],
      [-0.24, 0.05, 0.08],
      [-0.4, -0.03, 0.12],
    ],
    radius: 0.05,
  },
];
/** Crows on its limbs, about its foot, and which way each looks. */
export const PERCHES = [
  { x: 0.7, y: 1.6, turn: 0.4 },
  { x: 1.02, y: 1.77, turn: -0.5 },
  { x: -0.34, y: 1.63, turn: 0.9 },
  { x: 0.46, y: 1.965, turn: -0.3 },
  { x: -0.6, y: 1.6, turn: 0.2 },
];
