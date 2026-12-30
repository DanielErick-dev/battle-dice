import { Document } from "@gltf-transform/core";
import { MeshoptSimplifier } from "meshoptimizer";
import { beforeAll, describe, expect, it } from "vitest";
import { faceOf, simplifyKeepingFace } from "./face.mjs";

const SIDE = 24;

/** A wavy upright sheet at the front (the head's), another behind it (the hair) and one below (the body's). */
function figure() {
  const document = new Document();
  const buffer = document.createBuffer();
  const [positions, bones, indices] = [[], [], []];
  for (const [low, depth, bone] of [
    [1.5, 0.1, 1],
    [1.5, -0.3, 1],
    [0, 0.1, 0],
  ]) {
    const first = positions.length / 3;
    for (let row = 0; row < SIDE; row++)
      for (let column = 0; column < SIDE; column++) {
        positions.push(column / SIDE, low + (row / SIDE) * 0.5, depth + Math.sin(row + column) * 0.001);
        bones.push(bone, 0, 0, 0);
        if (row === 0 || column === 0) continue;
        const at = first + row * SIDE + column;
        indices.push(at, at - 1, at - SIDE, at - 1, at - SIDE - 1, at - SIDE);
      }
  }
  const count = positions.length / 3;
  const accessor = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setIndices(accessor("SCALAR", new Uint32Array(indices)))
    .setAttribute("POSITION", accessor("VEC3", new Float32Array(positions)))
    .setAttribute("NORMAL", accessor("VEC3", new Float32Array(count * 3).fill(0.577)))
    .setAttribute("JOINTS_0", accessor("VEC4", new Uint16Array(bones)))
    .setAttribute(
      "WEIGHTS_0",
      accessor(
        "VEC4",
        new Float32Array(count * 4).map((_, at) => (at % 4 === 0 ? 1 : 0)),
      ),
    );
  document.createMesh().addPrimitive(primitive);
  const joints = ["mixamorig:Hips", "mixamorig:Head"].map((name) => document.createNode(name));
  joints.reduce((skin, joint) => skin.addJoint(joint), document.createSkin());
  return { document, primitive, joints };
}

const faceRows = (primitive) => {
  const at = [];
  const position = primitive.getAttribute("POSITION");
  return Array.from({ length: position.getCount() }, (_, index) => [...position.getElement(index, at)]).filter(
    ([, y, z]) => y >= 1.5 && z > 0,
  );
};

describe("simplifyKeepingFace", () => {
  beforeAll(() => MeshoptSimplifier.ready);

  it("takes for the face only the front of the head", () => {
    const { primitive, joints } = figure();
    const face = faceOf(primitive, joints);
    expect(face.reduce((sum, on) => sum + on, 0)).toBe(SIDE * SIDE);
    expect(face[0]).toBe(1);
  });

  it("thins the body and leaves every vertex of the face", () => {
    const { document, primitive } = figure();
    const before = faceRows(primitive);
    simplifyKeepingFace(SIDE * SIDE)(document);
    expect(faceRows(primitive)).toHaveLength(before.length);
    expect(primitive.getAttribute("POSITION").getCount()).toBeLessThan(SIDE * SIDE * 2);
  });
});
