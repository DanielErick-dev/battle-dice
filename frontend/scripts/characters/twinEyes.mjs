// Gives a face its good eye twice: Meshy may paint one eye whole and cut the other over several pieces, coarse and torn.
import sharp from "sharp";

/** Texels painted past a triangle's edge, so the seams between pieces show no gap. */
const PAST = 3;
/** Inside this share of the patch the copy is full; from there to its rim it fades into the face. */
const SOLID = 0.7;

/** Shares of the three corners at a point, or null for a flat triangle; outside it some are negative. */
export function sharesAt([a, b, c], [x, y]) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.abs(area) < 1e-14) return null;
  const second = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area;
  const third = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
  return [1 - second - third, second, third];
}

/** How much of the copy shows this far from the eye's middle (1 is the patch's rim). */
export function strength(distance) {
  const t = Math.min(1, Math.max(0, (1 - distance) / (1 - SOLID)));
  return t * t * (3 - 2 * t);
}

const blend = (corners, shares, axis) =>
  corners[0][axis] * shares[0] + corners[1][axis] * shares[1] + corners[2][axis] * shares[2];

/** `good`: -1 when the eye to copy is at x < 0, else 1. `x`, `y`, `reach`: its place and patch, as shares of the height. */
export function twinEyes({ good, x, y, reach }) {
  return async (document) => {
    const primitive = document.getRoot().listMeshes()[0].listPrimitives()[0];
    const indices = primitive.getIndices().getArray();
    const [spots, uv] = ["POSITION", "TEXCOORD_0"].map((name) => primitive.getAttribute(name).getArray());
    let [low, high] = [Infinity, -Infinity];
    for (let at = 1; at < spots.length; at += 3) [low, high] = [Math.min(low, spots[at]), Math.max(high, spots[at])];
    const tall = high - low;
    const material = primitive.getMaterial();

    // Seen from the front, both eyes measured outwards from the nose: the copy is then a lookup.
    const sides = { [-1]: [], 1: [] };
    for (let at = 0; at < indices.length; at += 3) {
      const corners = [0, 1, 2].map((corner) => {
        const vertex = indices[at + corner];
        return [
          spots[vertex * 3] / tall,
          (spots[vertex * 3 + 1] - low) / tall,
          spots[vertex * 3 + 2] / tall,
          uv[vertex * 2],
          uv[vertex * 2 + 1],
        ];
      });
      const [a, b, c] = corners;
      const facing = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const middle = [0, 1, 2].map((axis) => (a[axis] + b[axis] + c[axis]) / 3);
      const side = Math.sign(middle[0]);
      if (!facing || middle[2] <= 0 || side === 0) continue;
      if (Math.hypot(Math.abs(middle[0]) - x, middle[1] - y) > reach * 1.3) continue;
      sides[side].push(corners.map(([across, ...rest]) => [across * side, ...rest]));
    }
    const lookup = (point) => {
      let [best, depth] = [null, -Infinity];
      for (const corners of sides[good]) {
        const shares = sharesAt(corners, point);
        if (!shares || Math.min(...shares) < -0.001) continue;
        const front = blend(corners, shares, 2);
        if (front > depth) [best, depth] = [[blend(corners, shares, 3), blend(corners, shares, 4)], front];
      }
      return best;
    };

    const texture = material.getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const from = Buffer.from(data);
    const sample = ([u, v], channel) => {
      const [px, py] = [u * width - 0.5, v * height - 0.5];
      const [left, top] = [Math.floor(px), Math.floor(py)];
      const [fx, fy] = [px - left, py - top];
      const texel = (column, row) => from[(row * width + column) * 3 + channel];
      return (
        (texel(left, top) * (1 - fx) + texel(left + 1, top) * fx) * (1 - fy) +
        (texel(left, top + 1) * (1 - fx) + texel(left + 1, top + 1) * fx) * fy
      );
    };

    // The nearest triangle to each texel says where on the face it is.
    const claims = new Map();
    for (const corners of sides[-good]) {
      const flat = corners.map((corner) => [corner[3] * width, corner[4] * height]);
      const [us, vs] = [flat.map(([u]) => u), flat.map(([, v]) => v)];
      for (let row = Math.floor(Math.min(...vs)) - PAST; row <= Math.max(...vs) + PAST; row++)
        for (let column = Math.floor(Math.min(...us)) - PAST; column <= Math.max(...us) + PAST; column++) {
          const shares = sharesAt(flat, [column + 0.5, row + 0.5]);
          if (!shares) continue;
          const outside = Math.max(0, -Math.min(...shares));
          const key = row * width + column;
          if (outside >= (claims.get(key)?.outside ?? Infinity)) continue;
          claims.set(key, { outside, point: [blend(corners, shares, 0), blend(corners, shares, 1)] });
        }
    }
    let painted = 0;
    for (const [key, { point }] of claims) {
      const share = strength(Math.hypot(point[0] - x, point[1] - y) / reach);
      const source = share > 0 && lookup(point);
      if (!source) continue;
      painted++;
      for (let channel = 0; channel < 3; channel++) {
        const at = key * 3 + channel;
        data[at] = Math.round(from[at] * (1 - share) + sample(source, channel) * share);
      }
    }
    if (painted === 0) throw new Error("No eye found where the manifest says");
    const image = await sharp(data, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();
    texture.setImage(new Uint8Array(image)).setMimeType("image/png");
    console.log(`  the good eye copied over ${painted} texels of the other`);
  };
}
