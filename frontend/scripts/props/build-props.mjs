#!/usr/bin/env node
// Shrinks static Meshy models (props) for the web. Usage: docs/assets.md.
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { dedup, meshopt, prune, resample, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { createIO, outputDir } from "../gltf/io.mjs";
import { encodeKtx2 } from "../gltf/ktx2.mjs";
import { PROPS, TEXTURE_SIZE } from "./manifest.mjs";
import { cropBehind, dropCrumbs, dropSkins, keepWhere, repairNormals, sloppySimplify } from "./meshOps.mjs";

const { values } = parseArgs({
  options: { source: { type: "string" }, only: { type: "string" }, out: { type: "string" } },
});
if (!values.source) {
  console.error(
    "Usage: build-props.mjs --source <folder with one subfolder per character> [--only <id>] [--out <folder>]",
  );
  process.exit(1);
}

const OUTPUT_DIR = outputDir(values.out, "props");
const io = await createIO();
await mkdir(OUTPUT_DIR, { recursive: true });

for (const [
  id,
  {
    file,
    vertices,
    texture = TEXTURE_SIZE,
    emissive,
    sloppy = false,
    sloppyError,
    cropZ,
    keeps,
    error = 0.01,
    out,
    skinned = false,
    animated = false,
  },
] of Object.entries(PROPS)) {
  if (values.only && values.only !== id) continue;
  const document = await io.read(path.join(values.source, file));
  const root = document.getRoot();
  // Made in Blender at the size they ship: only packed, their clips, materials and vertex colours kept as they are.
  if (animated) {
    await document.transform(
      resample(),
      dedup(),
      prune(),
      textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texture, texture] }),
      meshopt({ encoder: MeshoptEncoder, level: "medium" }),
    );
    await write(id, document, out ?? file.replace("/props/", "/"));
    continue;
  }
  // Only the colour is worth its bytes at this size; normal and roughness maps go.
  for (const material of root.listMaterials()) {
    material.setNormalTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8);
  }
  if (cropZ !== undefined) await document.transform(cropBehind(cropZ));
  if (keeps)
    await document.transform(
      keepWhere(() => keeps),
      dropCrumbs(),
    );
  if (!skinned) dropSkins(document);
  const count = root.listMeshes()[0].listPrimitives()[0].getAttribute("POSITION").getCount();
  await document.transform(
    dedup(),
    weld(),
    sloppy
      ? sloppySimplify(Math.min(1, vertices / count), sloppyError)
      : simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, vertices / count), error }),
    repairNormals(),
    // A nearly black glow map needs no more than a few specks' worth of pixels.
    ...(emissive
      ? [textureCompress({ encoder: sharp, targetFormat: "webp", resize: [emissive, emissive], slots: /emissive/ })]
      : []),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [texture, texture] }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await write(id, document, out ?? file.replace("/props/", "/"));
}

/** Same layout as the source: one folder per character (props/<codeId>/<name>.glb). */
async function write(id, document, name) {
  const output = path.join(OUTPUT_DIR, name);
  await mkdir(path.dirname(output), { recursive: true });
  await encodeKtx2(document, output);
  await io.write(output, document);
  const { size } = await stat(output);
  console.log(`${id}: ${(size / 1024).toFixed(0)} KB → ${path.relative(process.cwd(), output)}`);
}
