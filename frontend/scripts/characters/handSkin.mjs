// Hands Meshy painted darker than the face (in the art they hung in the shade): brought to the skin of the neck.
import sharp from "sharp";
import { hsl } from "./hair.mjs";
import { sharesAt } from "./twinEyes.mjs";

/** Heights of the neck's skin, as shares of the figure's. */
const NECK = [0.845, 0.875];
const isSkin = ({ hue, saturation, light }) =>
  (hue < 42 || hue > 340) && saturation > 0.16 && light > 0.12 && light < 0.92;

/** A hand's texel as the neck's skin: its own light and shade kept, softened by `keep`, round the new colour. */
export function asSkin(texel, hand, neck, keep = 0.75) {
  return texel.map((value, channel) =>
    Math.min(255, neck[channel] * (Math.max(1, value) / Math.max(1, hand[channel])) ** keep),
  );
}

export function matchHands() {
  return async (document) => {
    const root = document.getRoot();
    const primitive = root.listMeshes()[0].listPrimitives()[0];
    const [position, uv, bones, weights] = ["POSITION", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"].map((name) =>
      primitive.getAttribute(name),
    );
    const names = root
      .listSkins()[0]
      .listJoints()
      .map((joint) => joint.getName());
    const texture = primitive.getMaterial().getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let tall = 0;
    for (let vertex = 0; vertex < position.getCount(); vertex++)
      tall = Math.max(tall, position.getElement(vertex, [])[1]);
    const held = (vertex, pattern) =>
      bones
        .getElement(vertex, [])
        .reduce(
          (sum, joint, slot) => sum + (pattern.test(names[joint]) ? weights.getElement(vertex, [])[slot] : 0),
          0,
        ) > 0.5;

    const texelsOf = (belongs) => {
      const found = new Set();
      const indices = primitive.getIndices().getArray();
      for (let at = 0; at < indices.length; at += 3) {
        const triangle = [indices[at], indices[at + 1], indices[at + 2]];
        if (!triangle.every(belongs)) continue;
        const corners = triangle.map((vertex) => {
          const [u, v] = uv.getElement(vertex, []);
          return [u * info.width, v * info.height];
        });
        const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
        for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.max(...ys) + 1; y++)
          for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.max(...xs) + 1; x++) {
            const shares = sharesAt(corners, [x + 0.5, y + 0.5]);
            // A little past the edges too, or the old skin would show along the seams.
            if (shares && Math.min(...shares) > -0.6 && x >= 0 && y >= 0 && x < info.width && y < info.height)
              found.add(y * info.width + x);
          }
      }
      return [...found].filter((texel) => isSkin(hsl(data[texel * 3], data[texel * 3 + 1], data[texel * 3 + 2])));
    };
    const mean = (texels) =>
      [0, 1, 2].map((channel) => texels.reduce((sum, texel) => sum + data[texel * 3 + channel], 0) / texels.length);

    const hands = texelsOf((vertex) => held(vertex, /Hand/));
    const neck = texelsOf((vertex) => {
      const [, y, z] = position.getElement(vertex, []);
      return y / tall > NECK[0] && y / tall < NECK[1] && z > 0 && held(vertex, /(Neck|Head)$/);
    });
    if (hands.length === 0 || neck.length === 0) throw new Error("No bare hands or no neck to match them to");
    const [from, to] = [mean(hands), mean(neck)];
    for (const texel of hands)
      asSkin([...data.subarray(texel * 3, texel * 3 + 3)], from, to).forEach((value, channel) => {
        data[texel * 3 + channel] = value;
      });
    const image = await sharp(data, { raw: info }).png().toBuffer();
    texture.setImage(new Uint8Array(image)).setMimeType("image/png");
    console.log(`  hands from ${from.map(Math.round)} to the neck's ${to.map(Math.round)}`);
  };
}
