// Thin locks over a face: Meshy paints their tips with the skin behind them. Told apart by how thin they are.
import sharp from "sharp";
import { covered } from "./facePaint.mjs";
import { sharesAt } from "./twinEyes.mjs";

/** Cells of the grid the triangles are looked up in, per figure's height. */
const CELLS = 400;
const GROWN = 2;
/** A lock hangs, so its sides look level: a jaw's underside or a nostril, thin where they meet the front, look down. */
const LEVEL = 0.55;
/** Redder than skin: the collar's lining. */
const isCloth = (red, green) => red > green * 1.75 + 12;

/** Distance from a triangle's middle to the nearest surface facing the other way, front to back, or Infinity. */
export function thickness(middle, facing, others) {
  let nearest = Infinity;
  for (const other of others) {
    if (Math.sign(other.facing) === Math.sign(facing)) continue;
    const shares = sharesAt(other.corners, middle);
    if (!shares || Math.min(...shares) < 0) continue;
    const depth = other.corners.reduce((sum, corner, index) => sum + corner[2] * shares[index], 0);
    const through = (middle[2] - depth) * Math.sign(facing);
    if (through > 0) nearest = Math.min(nearest, through);
  }
  return nearest;
}

/** `thin`: the thickest a lock gets; `low`, `high`, `back`: where they hang; `mouth`: half the width
 * of the middle of the face, without any; all shares of the height. `colour`: the hair's. */
export function darkenTips({ thin, low, high, back, mouth, colour }) {
  return async (document) => {
    const primitive = document.getRoot().listMeshes()[0].listPrimitives()[0];
    const indices = primitive.getIndices().getArray();
    const [position, uv] = ["POSITION", "TEXCOORD_0"].map((name) => primitive.getAttribute(name).getArray());
    let tall = 0;
    for (let at = 1; at < position.length; at += 3) tall = Math.max(tall, position[at]);

    const triangles = [];
    const grid = new Map();
    for (let at = 0; at < indices.length; at += 3) {
      const vertices = [indices[at], indices[at + 1], indices[at + 2]];
      const corners = vertices.map((vertex) => [0, 1, 2].map((axis) => position[vertex * 3 + axis] / tall));
      if (corners.every(([, y, z]) => y < low || y > high || z < back)) continue;
      if (corners.some(([x, , z]) => Math.abs(x) < mouth && z > back)) continue;
      const [a, b, c] = corners;
      const facing = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const [p, q] = [b, c].map((corner) => corner.map((value, axis) => value - a[axis]));
      const slope = p[2] * q[0] - p[0] * q[2];
      const steep = Math.abs(slope) / Math.hypot(slope, facing, p[1] * q[2] - p[2] * q[1]);
      if (!(steep < LEVEL)) continue;
      const triangle = { vertices, corners, facing };
      triangles.push(triangle);
      const cell = (axis, pick) => Math.floor(pick(...corners.map((corner) => corner[axis])) * CELLS);
      for (let x = cell(0, Math.min); x <= cell(0, Math.max); x++)
        for (let y = cell(1, Math.min); y <= cell(1, Math.max); y++) {
          const key = `${x},${y}`;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(triangle);
        }
    }

    const texture = primitive.getMaterial().getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let tips = 0;
    for (const { vertices, corners, facing } of triangles) {
      const middle = [0, 1, 2].map((axis) => (corners[0][axis] + corners[1][axis] + corners[2][axis]) / 3);
      const near = grid.get(`${Math.floor(middle[0] * CELLS)},${Math.floor(middle[1] * CELLS)}`) ?? [];
      if (thickness(middle, facing, near) > thin) continue;
      tips++;
      const flat = vertices.map((vertex) => [uv[vertex * 2] * info.width, uv[vertex * 2 + 1] * info.height]);
      const left = Math.floor(Math.min(...flat.map(([x]) => x))) - GROWN;
      const top = Math.floor(Math.min(...flat.map(([, y]) => y))) - GROWN;
      const width = Math.ceil(Math.max(...flat.map(([x]) => x))) + GROWN - left;
      const height = Math.ceil(Math.max(...flat.map(([, y]) => y))) + GROWN - top;
      const mask = covered([flat.map(([x, y]) => [x - left, y - top])], width, height);
      for (let key = 0; key < mask.length; key++) {
        const [x, y] = [key % width, Math.floor(key / width)];
        let on = false;
        for (let dy = -1; dy <= 1 && !on; dy++)
          for (let dx = -1; dx <= 1 && !on; dx++)
            on = x + dx >= 0 && x + dx < width && Boolean(mask[(y + dy) * width + x + dx]);
        const texel = ((y + top) * info.width + x + left) * 3;
        if (on && !isCloth(data[texel], data[texel + 1])) colour.forEach((value, part) => (data[texel + part] = value));
      }
    }
    const image = await sharp(data, { raw: info }).png().toBuffer();
    texture.setImage(new Uint8Array(image)).setMimeType("image/png");
    console.log(`  ${tips} triangles of thin hair painted as hair`);
  };
}
