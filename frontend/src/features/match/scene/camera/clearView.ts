/** Turning a front shot aside so nobody stands between the lens and the one it films. */

/** A place on the ground. */
type Spot = Readonly<{ x: number; z: number }>;

/** Turns off the front that are tried (radians), and how near the line of sight a figure stands to be in the way. */
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05];
const IN_THE_WAY = 1.1;
/** How much of a clear view a full quarter turn off the front is worth. */
const TURN_COST = 0.55;

/** The turn (radians about the vertical) from `front` that sees `target` best past the `others`. */
export function clearTurn(target: Spot, front: Spot, distance: number, others: Iterable<Spot>): number {
  const crowd = [...others];
  let best = { turn: 0, cost: Infinity };
  for (const turn of TURNS) {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const [dx, dz] = [front.x * cos + front.z * sin, front.z * cos - front.x * sin];
    let cost = (Math.abs(turn) / (Math.PI / 2)) * TURN_COST;
    for (const { x, z } of crowd) {
      const along = (x - target.x) * dx + (z - target.z) * dz;
      const off = Math.abs((x - target.x) * dz - (z - target.z) * dx);
      if (along > 0.2 && along < distance) cost += Math.max(0, 1 - off / IN_THE_WAY);
    }
    if (cost < best.cost - 1e-6) best = { turn, cost };
  }
  return best.turn;
}
