import { describe, expect, it } from "vitest";
import { seededRandom } from "@/game/domain/core/random";
import { lookAt, neighbourOf, nextMood } from "./moods";

describe("moods round the fire", () => {
  it("only talks when someone is beside them", () => {
    const random = seededRandom(3);
    const alone = Array.from({ length: 60 }, () => nextMood(random, false).mood);
    const beside = Array.from({ length: 60 }, () => nextMood(random, true).mood);
    expect(alone).not.toContain("chat");
    expect(new Set(beside)).toEqual(new Set(["warm", "chat"]));
  });

  it("finds the nearest one on the same side of the fire", () => {
    const [me, mate, rival] = [
      { x: -1.4, z: 0 },
      { x: -2.55, z: 0.2 },
      { x: 0.2, z: 0 },
    ];
    expect(neighbourOf(me, [me, mate, rival])).toBe(mate);
    expect(neighbourOf(rival, [me, mate, rival])).toBeNull();
  });

  it("turns the head towards what it looks at, no further than a neck goes", () => {
    const here = { x: 0, z: 0, turn: 0 };
    expect(lookAt(here, [1, 1.55, 1]).yaw).toBeCloseTo(Math.PI / 4);
    expect(lookAt(here, [-1, 1.55, 1]).yaw).toBeLessThan(0);
    expect(lookAt(here, [0, 0.4, 1]).pitch).toBeGreaterThan(0);
    expect(Math.abs(lookAt(here, [0.1, 1.55, -5]).yaw)).toBeLessThan(1);
    // Someone turned that way already looks straight ahead.
    expect(lookAt({ ...here, turn: 0.5 }, [Math.sin(0.5), 1.55, Math.cos(0.5)]).yaw).toBeCloseTo(0);
  });
});
