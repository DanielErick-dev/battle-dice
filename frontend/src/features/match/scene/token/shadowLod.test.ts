import { describe, expect, it } from "vitest";
import { Group, Mesh } from "three";
import { shadowCasters, throwsShadow } from "./shadowLod";

describe("a figure's shadow by distance", () => {
  it("is thrown near the camera and dropped far from it", () => {
    expect(throwsShadow(18, false)).toBe(true);
    expect(throwsShadow(60, true)).toBe(false);
  });

  it("keeps what it had on the line between the two", () => {
    expect(throwsShadow(40, true)).toBe(true);
    expect(throwsShadow(40, false)).toBe(false);
  });

  it("only touches the meshes that cast one", () => {
    const root = new Group();
    const [body, ghost] = [new Mesh(), new Mesh()];
    body.castShadow = true;
    root.add(body, ghost);
    expect(shadowCasters(root)).toEqual([body]);
  });
});
