import { describe, expect, it } from "vitest";
import { Bone, BoxGeometry, Mesh, MeshBasicMaterial, Skeleton, SkinnedMesh } from "three";
import { boundLoosely } from "./looseBounds";

describe("loose bounds for skinned meshes", () => {
  it("grows the rest-pose sphere and lets the mesh be culled", () => {
    const mesh = new SkinnedMesh(new BoxGeometry(2, 2, 2), new MeshBasicMaterial());
    mesh.bind(new Skeleton([new Bone()]));
    mesh.frustumCulled = false;
    boundLoosely(mesh, 2);
    expect(mesh.frustumCulled).toBe(true);
    expect(mesh.boundingSphere?.radius).toBeCloseTo(Math.sqrt(3) * 2);
  });

  it("leaves plain meshes alone", () => {
    const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    mesh.frustumCulled = false;
    boundLoosely(mesh);
    expect(mesh.frustumCulled).toBe(false);
  });
});
