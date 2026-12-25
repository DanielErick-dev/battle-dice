import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CORD, cordLine, cordTopology, LOOP_SHARE, skinCord } from "./cord";

const start = new Vector3(0, 1.15, 0);
const chest = new Vector3(4, 1.35, 0);
const FREE = Math.round(CORD.rings * (1 - LOOP_SHARE));

function lineAt(tension: number, from = start) {
  const line = Array.from({ length: CORD.rings }, () => new Vector3());
  cordLine(line, { start: from, chest, loop: 0.36, tension, time: 1.3 });
  return line;
}

describe("the charm's cord", () => {
  it("runs from her hand to the near side of the chest, then round it", () => {
    const line = lineAt(0);
    expect(line[0]!.distanceTo(start)).toBeLessThan(1e-6);
    expect(line[FREE]!.x).toBeLessThan(chest.x - 0.25);
    for (const { x, z } of line.slice(FREE)) expect(Math.hypot(x - chest.x, z - chest.z)).toBeCloseTo(0.36, 1);
  });

  it("has no jump where the loops begin", () => {
    const line = lineAt(0.5);
    expect(line[FREE]!.distanceTo(line[FREE - 1]!)).toBeLessThan(0.15);
  });

  it("hangs when slack and straightens when she pulls", () => {
    const lowest = (tension: number) =>
      Math.min(
        ...lineAt(tension)
          .slice(0, FREE)
          .map(({ y }) => y),
      );
    expect(lowest(0)).toBeLessThan(0.95);
    expect(lowest(1)).toBeGreaterThan(1.1);
  });

  it.each([start, chest])("skins every corner with a unit normal, even with nowhere to go", (from) => {
    const corners = CORD.rings * (CORD.sides + 1);
    const positions = new Float32Array(corners * 3);
    const normals = new Float32Array(corners * 3);
    const lengths = new Float32Array(corners);
    skinCord(lineAt(1, from), () => 0.03, positions, normals, lengths);
    expect(positions.every(Number.isFinite)).toBe(true);
    for (let at = 0; at < normals.length; at += 3) {
      expect(Math.hypot(normals[at]!, normals[at + 1]!, normals[at + 2]!)).toBeCloseTo(1, 4);
    }
    expect(lengths.at(-1)).toBeGreaterThan(4 * LOOP_SHARE);
    expect(Math.max(...cordTopology(CORD.rings).index)).toBe(corners - 1);
  });
});
