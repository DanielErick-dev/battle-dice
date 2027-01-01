import { seededRandom } from "@/game/domain/core/random";

/** Where his fist lands, on the ice (stage units: he stands 1.7 tall at the origin, on y = 0). */
export const IMPACT = { x: -0.78, z: 0.24 };

/** The floe he stands on: how far out it reaches, and how deep it goes. */
export const FLOE = { reach: 1.5, depth: 0.62 };

/** A spear of ice behind him: where it breaks out, how tall and thick, how it leans, and how far it is from the blow. */
export interface Spear {
  x: number;
  z: number;
  tall: number;
  thick: number;
  /** Radians outwards from upright. */
  lean: number;
  /** Which way it leans, radians round from +x. */
  facing: number;
  away: number;
}

/** Spears to a clump. */
const CLUMP = 4;

/** Spears in clumps round the back of the floe, a great one in each with smaller ones splayed about it, never as high as his ears. */
export function spears(count: number): Spear[] {
  const random = seededRandom(73);
  const clumps = Math.ceil(count / CLUMP);
  return Array.from({ length: count }, (_, index) => {
    const clump = Math.floor(index / CLUMP);
    const lesser = index % CLUMP;
    // Round the back only, from one side of him to the other.
    const middle = Math.PI * (1.04 + (0.92 * clump) / (clumps - 1));
    const splay = lesser === 0 ? 0 : (lesser % 2 ? 1 : -1) * (0.1 + 0.07 * lesser);
    const angle = Math.min(Math.PI * 1.98, Math.max(Math.PI * 1.02, middle + splay));
    const behind = Math.sin(angle - Math.PI) ** 2;
    const out = 1.2 - 0.07 * lesser + random() * 0.05;
    const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
    const share = lesser === 0 ? 1 : 0.62 - 0.12 * lesser + random() * 0.16;
    return {
      x,
      z,
      tall: (0.75 + 0.4 * behind + random() * 0.25) * share,
      thick: (0.13 + random() * 0.05) * (0.45 + 0.55 * share),
      lean: 0.12 + random() * 0.14 + 0.07 * lesser,
      facing: angle + splay * 3.2,
      away: Math.hypot(x - IMPACT.x, z - IMPACT.z),
    };
  });
}

/** The floe's outline as [x, z] corners, ragged as broken ice. */
export function floeOutline(corners: number): [number, number][] {
  const random = seededRandom(19);
  return Array.from({ length: corners }, (_, index) => {
    const angle = ((index + (random() - 0.5) * 0.6) / corners) * Math.PI * 2;
    const out = FLOE.reach * (0.86 + random() * 0.14);
    return [Math.cos(angle) * out, Math.sin(angle) * out];
  });
}

/** His two wolves, either side of him and a little behind: which way each looks, and seconds after the blow it howls. */
export const WOLVES = [
  { x: -0.92, z: -0.3, turn: 0.75, size: 1.15, howls: 1.3 },
  { x: 0.92, z: -0.26, turn: -0.8, size: 1.25, howls: 0.7 },
];

/** Snow blown up against the spears' feet. */
export const DRIFTS = [
  { x: -1.12, z: -0.5, wide: 0.42, high: 0.13 },
  { x: -0.62, z: -1.0, wide: 0.5, high: 0.17 },
  { x: 0.05, z: -1.18, wide: 0.55, high: 0.16 },
  { x: 0.68, z: -0.96, wide: 0.48, high: 0.18 },
  { x: 1.15, z: -0.42, wide: 0.4, high: 0.12 },
];
