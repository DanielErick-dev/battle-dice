import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { KitItem } from "./kits";
import { batchPieces } from "./pieceBatches";

const stone = new MeshStandardMaterial();
const wood = new MeshStandardMaterial();

function kit(): Group {
  const root = new Group();
  const piece = (name: string, ...materials: MeshStandardMaterial[]) => {
    const node = new Group();
    node.name = name;
    for (const material of materials) node.add(new Mesh(new BoxGeometry(), material));
    root.add(node);
  };
  piece("wall", stone);
  piece("door", stone, wood);
  return root;
}

const at = (piece: string, x: number, scale = 1): KitItem => ({ piece, x, y: 0, z: 0, turn: 0, scale });

describe("a kit's pieces in batches", () => {
  it("draws every piece of one material together", () => {
    const batches = batchPieces(kit(), [at("wall", 0), at("wall", 5), at("door", 9)]);
    expect(batches.map(({ material }) => material)).toEqual([stone, wood]);
    expect(batches.map(({ instanceCount }) => instanceCount)).toEqual([3, 1]);
  });

  it("sets each copy down at its own spot and size", () => {
    const [batch] = batchPieces(kit(), [at("wall", 0), at("wall", 5, 2)]);
    const matrix = batch!.getMatrixAt(1, new Matrix4());
    expect(new Vector3().setFromMatrixPosition(matrix).x).toBe(5);
    expect(new Vector3().setFromMatrixScale(matrix).x).toBeCloseTo(2);
  });

  it("keeps indexed and unindexed pieces apart, and skips pieces the kit lacks", () => {
    const root = kit();
    const loose = new Group();
    loose.name = "loose";
    loose.add(new Mesh(new BoxGeometry().toNonIndexed(), stone));
    root.add(loose);
    expect(batchPieces(root, [at("wall", 0), at("loose", 1), at("missing", 2)])).toHaveLength(2);
  });
});
