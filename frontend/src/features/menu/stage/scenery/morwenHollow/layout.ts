import { seededRandom } from "@/game/domain/core/random";

/** Thick end first: they come out of the earth past the rim, arch and dive back in (cut at the floor). */
export const ROOTS: { points: [number, number, number][]; radius: number }[] = [
  {
    points: [
      [-1.1, -0.05, -0.5],
      [-0.86, 0.13, -0.46],
      [-0.7, 0.07, -0.3],
      [-0.6, 0.01, -0.12],
    ],
    radius: 0.065,
  },
  {
    points: [
      [-0.95, -0.06, -0.95],
      [-0.66, 0.15, -0.8],
      [-0.44, 0.08, -0.72],
      [-0.26, 0.0, -0.62],
    ],
    radius: 0.06,
  },
  {
    points: [
      [-0.6, -0.06, -1.15],
      [-0.4, 0.1, -0.98],
      [-0.12, 0.05, -0.92],
      [0.08, 0.0, -0.95],
    ],
    radius: 0.045,
  },
  {
    points: [
      [1.12, -0.05, -0.36],
      [0.9, 0.11, -0.3],
      [0.78, 0.05, -0.12],
      [0.74, 0.0, 0.06],
    ],
    radius: 0.05,
  },
  {
    points: [
      [1.0, -0.05, -1.0],
      [0.86, 0.09, -0.98],
      [0.7, 0.0, -1.02],
    ],
    radius: 0.035,
  },
];

export const MUSHROOMS = [
  { x: -0.62, z: -0.05, cap: 0.045, height: 0.08, lean: 0.15 },
  { x: -0.55, z: -0.02, cap: 0.028, height: 0.05, lean: -0.2 },
  { x: -0.66, z: 0.04, cap: 0.02, height: 0.035, lean: 0.3 },
  { x: -0.22, z: -0.56, cap: 0.038, height: 0.07, lean: -0.1 },
  { x: -0.15, z: -0.6, cap: 0.024, height: 0.045, lean: 0.25 },
  { x: 0.72, z: 0.12, cap: 0.034, height: 0.06, lean: -0.15 },
  { x: 0.8, z: 0.08, cap: 0.022, height: 0.04, lean: 0.2 },
  { x: -0.85, z: 0.35, cap: 0.03, height: 0.05, lean: 0.1 },
];

/** A faint glow over each clump of mushrooms. */
export const SPORE_GLOWS = [
  { x: -0.6, z: -0.01, size: 0.32 },
  { x: -0.19, z: -0.58, size: 0.26 },
  { x: 0.76, z: 0.1, size: 0.24 },
  { x: -0.85, z: 0.35, size: 0.18 },
];

const STONES = 15;
const STONE_RING = 0.6;

/** The ring of small stones round the clearing, a little uneven. */
export function stoneRing() {
  const random = seededRandom(41);
  return Array.from({ length: STONES }, (_, index) => {
    const angle = (index / STONES) * Math.PI * 2 + (random() - 0.5) * 0.25;
    const radius = STONE_RING + (random() - 0.5) * 0.06;
    const size = 0.028 + random() * 0.026;
    return {
      position: [Math.cos(angle) * radius, size * 0.3, Math.sin(angle) * radius] as const,
      scale: [size * (1 + random() * 0.4), size * 0.7, size] as const,
      turn: random() * Math.PI,
    };
  });
}
