#!/usr/bin/env node
// Writes far/<id>.bin next to each character's GLB: a coarser list of triangles over the very same vertices, for when
// the figure is small on screen (see features/characters/core/farBody.ts). Run after build-characters.mjs.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { MeshoptSimplifier } from "meshoptimizer";
import { createIO, outputDir } from "../gltf/io.mjs";

const TARGET_TRIANGLES = 11_000;
/** How far the outline may stray, as a share of the figure's size: about a pixel where these are shown. */
const ERROR = 0.008;
/** How much a change of shading, and of the paint, counts against a cut. */
const NORMAL_WEIGHT = 0.15;
const PAINT_WEIGHT = 0.4;

/** The coarser triangles of a body of one primitive. */
function farTriangles(primitive) {
  const count = primitive.getAttribute("POSITION").getCount();
  const read = (name, size) => {
    const accessor = primitive.getAttribute(name);
    const values = new Float32Array(count * size);
    const element = [];
    for (let index = 0; index < count; index++) values.set(accessor.getElement(index, element), index * size);
    return values;
  };
  const [normals, paint] = [read("NORMAL", 3), read("TEXCOORD_0", 2)];
  const attributes = new Float32Array(count * 5);
  for (let index = 0; index < count; index++) {
    attributes.set(normals.subarray(index * 3, index * 3 + 3), index * 5);
    attributes.set(paint.subarray(index * 2, index * 2 + 2), index * 5 + 3);
  }
  const [kept, error] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(primitive.getIndices().getArray()),
    read("POSITION", 3),
    3,
    attributes,
    5,
    [NORMAL_WEIGHT, NORMAL_WEIGHT, NORMAL_WEIGHT, PAINT_WEIGHT, PAINT_WEIGHT],
    null,
    TARGET_TRIANGLES * 3,
    ERROR,
  );
  return { triangles: new Uint16Array(kept), error };
}
const { values } = parseArgs({ options: { only: { type: "string" }, out: { type: "string" } } });
const folder = outputDir(values.out, "characters");
const io = await createIO();
await mkdir(path.join(folder, "far"), { recursive: true });
for (const file of (await readdir(folder)).filter((name) => name.endsWith(".glb"))) {
  const id = path.basename(file, ".glb");
  if (values.only && values.only !== id) continue;
  const [primitive] = (await io.read(path.join(folder, file))).getRoot().listMeshes()[0].listPrimitives();
  const { triangles, error } = farTriangles(primitive);
  await writeFile(path.join(folder, "far", `${id}.bin`), triangles);
  console.log(
    `${id}: ${primitive.getIndices().getCount() / 3} → ${triangles.length / 3} triangles (${error.toFixed(4)})`,
  );
}
