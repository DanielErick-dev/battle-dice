/** How far of a walk is done at `progress` of its time: one pace for the `steady` share, then braking evenly to a stop. */
export function walked(progress: number, steady: number): number {
  const pace = 2 / (1 + steady);
  return progress < steady ? pace * progress : 1 - (pace * (1 - progress) ** 2) / (2 * (1 - steady));
}
