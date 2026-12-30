import { describe, expect, it } from "vitest";
import { BEAST_MS, JAWS_HEIGHT, LET_GO_SECONDS } from "@/features/characters/morwen/beastTiming";
import { isDown, stepMaul, type Maul, type MaulSignal } from "./maul";

const signal: MaulSignal = { id: 1, way: [0, 0, -1] };
const BITE = BEAST_MS.lunge / 1000;

/** Steps at 60 fps from `from` to `to`; dragged until `until`. */
function play(from: number, to: number, until: number, maul: Maul | null = null, sent: MaulSignal | null = signal) {
  let step = stepMaul(maul, sent, from < until, from);
  for (let now = from; now <= to; now += 1 / 60) step = stepMaul(step.maul, sent, now < until, now);
  return step;
}

describe("being taken by the wolf", () => {
  it("leaves everyone else alone", () => {
    expect(stepMaul(null, null, true, 3)).toEqual({ maul: null, offset: [0, 0, 0], pitch: 0, roll: 0 });
  });

  it("stands until the teeth close, then goes down on their back", () => {
    expect(play(0, BITE - 0.05, 9).pitch).toBe(0);
    const down = play(0, BITE + 0.6, 9);
    expect(down.pitch).toBeLessThan(-1.5);
    expect(down.offset[1]).toBeCloseTo(JAWS_HEIGHT);
    expect(isDown(down.maul)).toBe(true);
  });

  it("is tugged only along the way it is dragged", () => {
    const { offset } = play(0, BITE + 0.8, 9);
    expect(offset[0]).toBeCloseTo(0);
    expect(Math.abs(offset[2])).toBeLessThan(0.5);
  });

  it("gets up once the drag is over, and that bite never takes them again", () => {
    const still = BITE + 1.5;
    expect(play(0, still + LET_GO_SECONDS * 0.8, still).maul?.stage).toBe("down");
    const up = play(0, still + LET_GO_SECONDS + 1.2, still);
    expect(up).toMatchObject({ pitch: 0, offset: [0, 0, 0], maul: { stage: "over" } });
    expect(play(9, 12, 12, up.maul).pitch).toBe(0);
    expect(play(9, 9 + BITE + 0.6, 12, up.maul, { ...signal, id: 2 }).pitch).toBeLessThan(-1.5);
  });

  it("still gets up when something else takes the scene over", () => {
    const { maul } = play(0, BITE + 0.6, 9);
    expect(play(BITE + 0.6, BITE + 3, BITE + 0.7, maul, null)).toMatchObject({ maul: null, pitch: 0 });
  });
});
