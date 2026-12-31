import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { BoxGeometry, Group, Mesh, PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { FarBody, farUrl, showsFar } from "./farBody";

const MODELS = path.resolve("public/models/characters");

/** How many vertices a model's body has, from the GLB's own header. */
function verticesOf(file: string): number {
  const glb = readFileSync(file);
  const { meshes, accessors } = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  return accessors[meshes[0].primitives[0].attributes.POSITION].count;
}

describe("the bodies seen from afar", () => {
  it.each(readdirSync(MODELS).filter((name) => name.endsWith(".glb")))("%s has its coarser triangles", (name) => {
    const bytes = readFileSync(path.join(MODELS, farUrl(name)));
    const triangles = new Uint16Array(new Uint8Array(bytes).buffer);
    expect(triangles.length % 3).toBe(0);
    expect(triangles.reduce((most, index) => Math.max(most, index), 0)).toBeLessThan(
      verticesOf(path.join(MODELS, name)),
    );
  });

  it("take over once small on screen and leave a little later than they came", () => {
    expect([showsFar(200, false), showsFar(280, false), showsFar(280, true), showsFar(400, true)]).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });

  it("swap the triangles and keep the vertices", () => {
    const figure = new Group();
    const whole = new BoxGeometry();
    const body = new Mesh(whole);
    figure.add(body);
    const far = new FarBody(body, new Uint16Array([0, 1, 2]));
    const camera = new PerspectiveCamera(40);
    const seenFrom = (distance: number) => {
      camera.position.z = distance;
      camera.updateMatrixWorld();
      far.step(figure, 1.7, camera, 1080);
      return body.geometry;
    };
    expect(seenFrom(3)).toBe(whole);
    const coarse = seenFrom(30);
    expect(coarse.getIndex()?.count).toBe(3);
    expect(coarse.getAttribute("position")).toBe(whole.getAttribute("position"));
    expect(seenFrom(3)).toBe(whole);
  });
});
