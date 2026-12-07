// Re-encodes a built prop's textures as KTX2 (Basis) in place: `node scripts/props/ktx2.mjs public/models/props/board/chest.glb`.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRTextureBasisu } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { encodeToKTX2 } from "ktx2-encoder";
import sharp from "sharp";

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

async function imageDecoder(buffer) {
  const { data, info } = await sharp(Buffer.from(buffer)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

for (const file of process.argv.slice(2)) {
  const document = await io.read(file);
  for (const texture of document.getRoot().listTextures()) {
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
      isSetKTX2SRGBTransferFunc: !data,
      generateMipmap: true,
      qualityLevel: 128,
      imageDecoder,
    });
    console.log(`${file} ${slots.join("/")}: ${texture.getImage().byteLength} -> ${encoded.byteLength} bytes`);
    texture.setImage(encoded).setMimeType("image/ktx2");
  }
  document.createExtension(KHRTextureBasisu).setRequired(true);
  await io.write(file, document);
}
