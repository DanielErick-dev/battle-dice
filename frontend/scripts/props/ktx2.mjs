// Re-encodes GLB textures as KTX2 (Basis) in place: `node scripts/props/ktx2.mjs public/models/**/*.glb`.
import { pathToFileURL } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRTextureBasisu } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { encodeToKTX2 } from "ktx2-encoder";
import sharp from "sharp";

async function imageDecoder(buffer) {
  const { data, info } = await sharp(Buffer.from(buffer)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

/** Swaps every texture of the document for KTX2; the build scripts call it as their last step. */
export async function encodeKtx2(document, label = "") {
  const textures = document.getRoot().listTextures();
  for (const texture of textures) {
    if (texture.getMimeType() === "image/ktx2") continue;
    const slots = document
      .getGraph()
      .listParentEdges(texture)
      .map((edge) => edge.getName());
    const normal = slots.some((slot) => /normal/i.test(slot));
    const data = slots.some((slot) => /normal|metallicRoughness|occlusion/i.test(slot));
    // UASTC keeps normal maps clean; ETC1S is far smaller and fine for colour.
    const encoded = await encodeToKTX2(new Uint8Array(texture.getImage()), {
      isUASTC: normal,
      isNormalMap: normal,
      enableRDO: normal,
      rdoQualityLevel: 4,
      needSupercompression: normal,
      isSetKTX2SRGBTransferFunc: !data,
      generateMipmap: true,
      qualityLevel: 128,
      imageDecoder,
    });
    console.log(`${label} ${slots.join("/")}: ${texture.getImage().byteLength} -> ${encoded.byteLength} bytes`);
    texture.setImage(encoded).setMimeType("image/ktx2");
  }
  if (textures.length > 0) document.createExtension(KHRTextureBasisu).setRequired(true);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
  for (const file of process.argv.slice(2)) {
    const document = await io.read(file);
    await encodeKtx2(document, file);
    await io.write(file, document);
  }
}
