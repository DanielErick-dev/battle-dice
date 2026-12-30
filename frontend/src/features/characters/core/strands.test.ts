import { Bone, Group, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { distanceTo, keepOutside, strandsOf, type Limb } from "./strands";

const leg: Limb = { from: new Vector3(0, 1, 0), to: new Vector3(0, 0, 0), radius: 0.1 };
const ahead = new Vector3(0, 0, 1);

describe("cloth against a limb", () => {
  it("is measured to the limb's nearest end or side", () => {
    expect(distanceTo(new Vector3(0.3, 0.5, 0), leg)).toBeCloseTo(0.3);
    expect(distanceTo(new Vector3(0, -2, 0), leg)).toBeCloseTo(2);
  });

  it("comes out on its own side, even from beyond the limb", () => {
    const point = new Vector3(0, 0.5, -0.05);
    keepOutside(point, ahead, leg);
    expect(point.z).toBeCloseTo(0.1);
  });

  it("stays where it is when clear of the limb", () => {
    const point = new Vector3(0.2, 0.5, 0);
    keepOutside(point, ahead, leg);
    expect(point.toArray()).toEqual([0.2, 0.5, 0]);
  });
});

describe("a figure's strands", () => {
  function figureWithHair() {
    const figure = new Group();
    const head = new Bone();
    head.position.y = 2;
    figure.add(head);
    let above = head;
    for (let link = 0; link < 4; link++) {
      const bone = new Bone();
      bone.name = `Hair_0_${link}`;
      bone.position.y = link === 0 ? 0 : -0.2;
      above.add(bone);
      above = bone;
    }
    return { figure, tip: above };
  }
  const placeOf = (tip: Bone) => tip.getWorldPosition(new Vector3());

  it("are none without the bones for them", () => {
    expect(strandsOf(new Group())).toBeNull();
  });

  it("trail behind a move, keep their length and settle again", () => {
    const { figure, tip } = figureWithHair();
    const strands = strandsOf(figure)!;
    const rest = placeOf(tip);
    strands.step(1 / 60);
    for (let frame = 0; frame < 5; frame++) {
      figure.position.x += 0.1;
      strands.step(1 / 60);
    }
    const trailing = placeOf(tip);
    expect(trailing.x).toBeLessThan(figure.position.x - 0.02);
    expect(trailing.distanceTo(new Vector3(figure.position.x, 2, 0))).toBeLessThanOrEqual(0.6001);
    for (let frame = 0; frame < 240; frame++) strands.step(1 / 60);
    expect(placeOf(tip).x).toBeCloseTo(figure.position.x + rest.x, 2);
  });
});
