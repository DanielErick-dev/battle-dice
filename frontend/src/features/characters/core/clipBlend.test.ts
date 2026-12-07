import { describe, expect, it } from "vitest";
import { ClipBlend, type Blendable } from "./clipBlend";

class FakeAction implements Blendable {
  weight = 0;
  stopped = false;
  getEffectiveWeight() {
    return this.weight;
  }
  setEffectiveWeight(weight: number) {
    this.weight = weight;
  }
  stop() {
    this.stopped = true;
  }
}

describe("blending clips", () => {
  it("crossfades one clip into the next and stops the old one", () => {
    const blend = new ClipBlend<FakeAction>();
    const [idle, run] = [new FakeAction(), new FakeAction()];
    blend.switchTo(idle, 0);
    blend.step(0);
    expect(idle.weight).toBe(1);
    blend.switchTo(run, 0.2);
    blend.step(0.1);
    expect(run.weight).toBeCloseTo(0.5);
    expect(idle.weight).toBeCloseTo(0.5);
    blend.step(0.1);
    expect(run.weight).toBe(1);
    expect(idle.stopped).toBe(true);
  });

  it("switching back mid-blend starts from the weights as they are, never jumping", () => {
    const blend = new ClipBlend<FakeAction>();
    const [idle, run] = [new FakeAction(), new FakeAction()];
    blend.switchTo(run, 0);
    blend.step(0);
    blend.switchTo(idle, 0.2);
    blend.step(0.05);
    const [runBefore, idleBefore] = [run.weight, idle.weight];
    blend.switchTo(run, 0.2);
    blend.step(0.001);
    expect(Math.abs(run.weight - runBefore)).toBeLessThan(0.02);
    expect(Math.abs(idle.weight - idleBefore)).toBeLessThan(0.02);
    expect(run.weight + idle.weight).toBeCloseTo(1);
  });

  it("keeps the weights adding up to one across three clips", () => {
    const blend = new ClipBlend<FakeAction>();
    const [a, b, c] = [new FakeAction(), new FakeAction(), new FakeAction()];
    blend.switchTo(a, 0);
    blend.step(0);
    blend.switchTo(b, 0.3);
    blend.step(0.1);
    blend.switchTo(c, 0.3);
    blend.step(0.15);
    expect(a.weight + b.weight + c.weight).toBeCloseTo(1);
  });
});
