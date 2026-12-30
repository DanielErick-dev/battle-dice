import type { Vec3 } from "@/features/shared/board/boardLayout";

export const FEATHERS = 14;
const FROM = 3.4;

/** One feather at `t` (0 to 1) of the show: rocking down round the figure from its own height, gone by the floor. */
export function featherAt(index: number, t: number): { position: Vec3; rotation: Vec3; size: number } {
  const own = fraction(index * 0.618);
  const other = fraction(index * 0.414 + 0.3);
  const start = own * 0.3;
  const fallen = Math.min(1, Math.max(0, (t - start) / (1 - start)));
  const angle = index * 2.4 + fallen * (1.2 + other);
  const rock = Math.sin(fallen * 11 + index);
  const reach = 0.55 + other * 0.75 + rock * 0.14;
  return {
    position: [Math.sin(angle) * reach, FROM * (1 - fallen) * (0.75 + own * 0.35) + 0.06, Math.cos(angle) * reach],
    rotation: [1.1 + rock * 0.5, angle, rock * 0.8],
    size: 0.3 * (0.75 + own * 0.5) * Math.min(1, fallen * 8) * Math.min(1, (1 - fallen) * 5),
  };
}

function fraction(value: number): number {
  return value - Math.floor(value);
}
