import { describe, expect, it } from "vitest";
import { chase, createChain, flight, gather, STREAMS, thickness, tubeInto } from "./stream";

const point = (chain: Float32Array, i: number) => [...chain.slice(i * 3, i * 3 + 3)] as [number, number, number];

describe("a bent stream", () => {
  it("never trails further apart than its spacing, however fast the hand goes", () => {
    const chain = createChain(12);
    gather(chain, 0.6, 1, 0);
    for (let step = 0; step < 40; step++)
      chase(chain, [Math.cos(step), 1 + (step % 3), Math.sin(step)], STREAMS.water, 1 / 30);
    for (let i = 1; i < 12; i++) {
      const [a, b] = [point(chain, i - 1), point(chain, i)];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThanOrEqual(STREAMS.water.spacing + 1e-5);
    }
  });

  it("curls round him while his hand rests, and stays out of his body", () => {
    const chain = createChain(20);
    gather(chain, 0.6, 1, 0);
    for (let step = 0; step < 120; step++) chase(chain, [0.6, 1, 0], STREAMS.water, 1 / 60);
    const tail = point(chain, 19);
    expect(Math.hypot(tail[0] - 0.6, tail[2])).toBeGreaterThan(0.4);
    expect(Math.hypot(tail[0], tail[2])).toBeGreaterThan(0.35);
  });

  it("flies off the way he faces and never goes under the ground", () => {
    expect(flight([0, 1, 0], [0, 1], 0)).toEqual([0, 1, 0]);
    const far = flight([0, 1, 0], [0, 1], 0.7);
    expect(far[2]).toBeGreaterThan(3);
    expect(flight([0, 0.2, 0], [1, 0], 2)[1]).toBeGreaterThan(0);
  });

  it("tapers to nothing at the tail", () => {
    expect(thickness(0.15)).toBeGreaterThan(thickness(0));
    expect(thickness(1)).toBe(0);
  });

  it("wraps a tube without a bad number, points on top of each other included", () => {
    const chain = createChain(6);
    gather(chain, 1, 2, 3);
    const [positions, normals] = [new Float32Array(6 * 9 * 3), new Float32Array(6 * 9 * 3)];
    tubeInto(chain, 8, () => 0.5, positions, normals);
    expect([...positions, ...normals].every(Number.isFinite)).toBe(true);
    expect(Math.hypot(normals[0]!, normals[1]!, normals[2]!)).toBeCloseTo(1);
    expect(Math.hypot(positions[0]! - 1, positions[1]! - 2, positions[2]! - 3)).toBeCloseTo(0.5);
  });
});
