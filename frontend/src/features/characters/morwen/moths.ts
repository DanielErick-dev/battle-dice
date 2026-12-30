import type { Spot } from "./beastAct";

export const MOTHS = 9;

/** One moth's place round her at `time`; `stir` (0 to 1) sends them wide, high and fast as she summons. */
export function mothAt(index: number, time: number, stir: number): { position: Spot; heading: number; size: number } {
  const own = (index * 0.618) % 1;
  const way = index % 2 === 0 ? 1 : -1;
  const angle = index * 2.4 + way * time * (0.35 + own * 0.3);
  const reach = 0.75 + own * 0.35 + Math.sin(time * 0.8 + index * 1.7) * 0.14 + stir * (0.35 + own * 0.5);
  const height = 0.35 + ((index * 0.37) % 1) * 1.5 + Math.sin(time * 1.3 + index * 2.3) * 0.16 + stir * 0.7 * own;
  return {
    position: [Math.sin(angle) * reach, height, Math.cos(angle) * reach],
    // Along the circle it flies.
    heading: angle + (way * Math.PI) / 2,
    size: 0.075 + own * 0.05 + stir * 0.03,
  };
}
