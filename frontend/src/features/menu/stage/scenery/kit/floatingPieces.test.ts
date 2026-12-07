import { BoxGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { describe, expect, it } from "vitest";
import { splitFloating } from "./floatingPieces";

/** A ground slab, a tower standing on it, and two rocks hanging in the air above. */
function scene() {
  const ground = new BoxGeometry(4, 0.2, 4).translate(0, 0.1, 0);
  const tower = new BoxGeometry(0.4, 2, 0.4).translate(0, 1.2, 0);
  const rock = new BoxGeometry(0.3, 0.3, 0.3).translate(1.5, 2, 0);
  const pebble = new BoxGeometry(0.3, 0.3, 0.3).translate(-1.5, 1.6, 1);
  return mergeGeometries([ground, tower, rock, pebble])!;
}

describe("splitting off floating pieces", () => {
  it("takes the loose pieces up in the air, each centred on itself, and keeps the rest", () => {
    const { rest, pieces } = splitFloating(scene(), { above: 1, minTriangles: 6 });
    expect(pieces).toHaveLength(2);
    const centres = pieces.map(({ centre }) => [centre.x, centre.y, centre.z].map((v) => Math.round(v * 10) / 10));
    expect(centres).toContainEqual([1.5, 2, 0]);
    expect(centres).toContainEqual([-1.5, 1.6, 1]);
    pieces[0]!.geometry.computeBoundingBox();
    expect(pieces[0]!.geometry.boundingBox!.max.y).toBeCloseTo(0.15);
    // Ground and tower, 12 triangles each: the tower rises past `above` but its foot is low.
    expect(rest.getIndex()!.count / 3).toBe(24);
  });

  it("leaves small or low pieces where they are", () => {
    expect(splitFloating(scene(), { above: 1, minTriangles: 20 }).pieces).toHaveLength(0);
    expect(splitFloating(scene(), { above: 1.8, minTriangles: 6 }).pieces).toHaveLength(1);
  });
});
