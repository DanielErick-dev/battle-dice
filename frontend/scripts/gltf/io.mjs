// Shared by the build scripts: one glTF reader/writer with meshopt ready, and small file helpers.
import { access } from "node:fs/promises";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

/** Reads and writes every extension the Meshy and kit files use, meshopt-compressed ones included. */
export async function createIO() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
}

export async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/** `public/models/<folder>` next to the scripts, unless `--out` points elsewhere (to compare a build). */
export function outputDir(out, folder) {
  return out ?? path.resolve(import.meta.dirname, "../../public/models", folder);
}
