import { seededRandom } from "@/game/domain/core/random";

/** Her dais, in stage units (she stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.45, lower: 1.68, step: 0.09 };

/** The great snowflake behind her: its middle, and how far its arms reach. */
export const FLAKE = { y: 1.24, z: -0.92, reach: 1.06 };

/** An ice lotus on the frozen lake: where, how wide it opens, and its share of the way round (0 to 1). */
export interface Lotus {
  x: number;
  z: number;
  size: number;
  turn: number;
}

/** Lotuses round the rim, big behind her and small in front, thinned out where they'd hide her feet. */
export function lotuses(count: number): Lotus[] {
  const random = seededRandom(27);
  return Array.from({ length: count }, (_, index) => {
    const turn = (index + 0.2 + random() * 0.6) / count;
    const angle = turn * Math.PI * 2;
    // 1 straight behind her, 0 straight in front.
    const behind = 0.5 - 0.5 * Math.sin(angle);
    const out = 1.02 + random() * 0.26;
    return {
      x: Math.cos(angle) * out,
      z: Math.sin(angle) * out,
      size: 0.09 + 0.1 * behind + random() * 0.05,
      turn,
    };
  });
}
