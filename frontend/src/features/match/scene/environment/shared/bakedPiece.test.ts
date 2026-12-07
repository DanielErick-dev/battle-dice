import { describe, expect, it } from "vitest";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from "three";
import { bakedParts } from "./bakedPiece";

function triangle(withNormals: boolean): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, -1], 3));
  geometry.setIndex([0, 1, 2]);
  if (withNormals) geometry.setAttribute("normal", new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  return geometry;
}

describe("baked kit pieces", () => {
  it("keeps every mesh of a piece, each with its own material", () => {
    const piece = new Group();
    const metal = new MeshStandardMaterial();
    const bars = new MeshStandardMaterial();
    piece.add(new Mesh(triangle(true), metal), new Mesh(triangle(true), bars));
    expect(bakedParts(piece).map((part) => part.material)).toEqual([metal, bars]);
  });

  it("gives a piece saved without normals flat ones, facing out of its face", () => {
    const piece = new Group();
    piece.add(new Mesh(triangle(false), new MeshStandardMaterial()));
    const [part] = bakedParts(piece);
    const normal = part!.geometry.getAttribute("normal");
    expect(normal.count).toBe(3);
    expect(normal.getY(0)).toBeCloseTo(1);
  });

  it("bakes the node's placement into the vertices", () => {
    const piece = new Group();
    piece.position.set(5, 0, 0);
    piece.add(new Mesh(triangle(true), new MeshStandardMaterial()));
    expect(bakedParts(piece)[0]!.geometry.getAttribute("position").getX(0)).toBeCloseTo(5);
    expect(bakedParts(undefined)).toEqual([]);
  });
});
