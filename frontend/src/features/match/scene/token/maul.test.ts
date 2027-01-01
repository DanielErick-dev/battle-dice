import { describe, expect, it } from "vitest";
import { BEAST_MS, LET_GO_SECONDS } from "@/features/characters/morwen/beastTiming";
import { isDown, stepMaul, type Maul, type MaulSignal } from "./maul";

const signal: MaulSignal = { id: 1 };
const BITE = BEAST_MS.lunge / 1000;
const RISE = 4;

/** Steps at 60 fps from `from` to `to`; dragged from `pulled` until `until`. */
function play(
  from: number,
  to: number,
  [pulled, until]: [number, number],
  maul: Maul | null = null,
  sent: MaulSignal | null = signal,
) {
  for (let now = from; now <= to; now += 1 / 60) maul = stepMaul(maul, sent, now > pulled && now < until, now, RISE);
  return maul;
}

describe("being taken by the wolf", () => {
  it("leaves everyone else alone", () => {
    expect(stepMaul(null, null, true, 3, RISE)).toBeNull();
  });

  it("stands until the teeth close, then goes down", () => {
    expect(play(0, BITE - 0.05, [BITE, 9])?.stage).toBe("caught");
    expect(isDown(play(0, BITE + 0.1, [BITE, 9]))).toBe(true);
  });

  it("is never dragged standing, even with the drag ahead of the clock", () => {
    expect(play(0, 0.75, [0.7, 9])?.stage).toBe("down");
  });

  it("gets up once the drag is over, taking its time, and that bite never takes them again", () => {
    const still = BITE + 1.5;
    expect(play(0, still + LET_GO_SECONDS * 0.8, [BITE, still])?.stage).toBe("down");
    expect(play(0, still + LET_GO_SECONDS + RISE * 0.9, [BITE, still])?.stage).toBe("rising");
    const up = play(0, still + LET_GO_SECONDS + RISE + 0.1, [BITE, still]);
    expect(up?.stage).toBe("over");
    expect(play(9, 12, [9, 12], up)?.stage).toBe("over");
    expect(play(9, 9 + BITE + 0.1, [20, 20], up, { id: 2 })?.stage).toBe("down");
  });

  it("still gets up when something else takes the scene over", () => {
    const maul = play(0, BITE + 0.6, [BITE, 9]);
    expect(play(BITE + 0.6, BITE + 2, [0, BITE + 0.7], maul, null)?.stage).toBe("rising");
    expect(play(BITE + 0.6, BITE + 7, [0, BITE + 0.7], maul, null)).toBeNull();
  });

  it("is on its feet at once if it has to run", () => {
    const rising = play(0, BITE + 2, [BITE, BITE + 0.5]);
    expect(rising?.stage).toBe("rising");
    expect(stepMaul(rising, signal, true, BITE + 2.1, RISE)?.stage).toBe("over");
  });
});
