// Moves the face's pieces of the paint to a strip of their own, with skin all round each: Meshy packs them against dark
// cloth, which bleeds across the seams once the picture is shrunk for the game or for the distance (its mipmaps).
import sharp from "sharp";
import { faceOf } from "./face.mjs";
import { hsl } from "./hair.mjs";

/** The strip added on the right, as a share of the picture's width. */
export const STRIP = 0.25;
/** Skin grown round each piece, and how much of its own edge is taken as already stained, in texels of a 2048 picture. */
const MARGIN = 14;
const STAINED = 2;
/** A piece too thin to lose its edge keeps it. */
const LEFT_OVER = 0.4;

/** Groups of triangles joined by shared vertices, only those with some of the face; each a list of triangle offsets. */
export function facePieces(indices, face) {
  const parent = Uint32Array.from(face, (_, index) => index);
  const find = (vertex) => {
    while (parent[vertex] !== vertex) vertex = parent[vertex] = parent[parent[vertex]];
    return vertex;
  };
  for (let at = 0; at < indices.length; at += 3)
    for (const other of [indices[at + 1], indices[at + 2]]) parent[find(other)] = find(indices[at]);
  const pieces = new Map();
  for (let vertex = 0; vertex < face.length; vertex++) if (face[vertex]) pieces.set(find(vertex), []);
  for (let at = 0; at < indices.length; at += 3) pieces.get(find(indices[at]))?.push(at);
  return [...pieces.values()].filter((triangles) => triangles.length > 0);
}

/** Boxes set in rows inside `width` × `height`, tallest first; null when they don't fit. */
export function packed(boxes, width, height) {
  const places = [];
  let [x, y, row] = [0, 0, 0];
  for (const index of boxes.map((_, at) => at).sort((a, b) => boxes[b].height - boxes[a].height)) {
    const box = boxes[index];
    if (x + box.width > width) [x, y, row] = [0, y + row, 0];
    if (box.width > width || y + box.height > height) return null;
    places[index] = { x, y };
    x += box.width;
    row = Math.max(row, box.height);
  }
  return places;
}

/** The texels of a box whose middle is inside one of the triangles (corners in the box's own texels). */
export function covered(triangles, width, height) {
  const mask = new Uint8Array(width * height);
  for (const [a, b, c] of triangles) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (area === 0) continue;
    const [left, right] = [Math.floor(Math.min(a[0], b[0], c[0])), Math.ceil(Math.max(a[0], b[0], c[0]))];
    const [top, bottom] = [Math.floor(Math.min(a[1], b[1], c[1])), Math.ceil(Math.max(a[1], b[1], c[1]))];
    for (let y = Math.max(0, top); y < Math.min(height, bottom); y++)
      for (let x = Math.max(0, left); x < Math.min(width, right); x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const side = (p, q) => ((q[0] - p[0]) * (py - p[1]) - (q[1] - p[1]) * (px - p[0])) / area >= 0;
        if (side(a, b) && side(b, c) && side(c, a)) mask[y * width + x] = 1;
      }
  }
  return mask;
}

const around = (at, width, length) => {
  const x = at % width;
  return [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width < length ? at + width : -1];
};

/** The mask without its outermost texels, unless that would leave little of it. */
function trimmed(mask, width, times) {
  let inner = mask;
  for (let time = 0; time < times; time++) {
    const last = inner;
    inner = last.map((on, at) =>
      on && around(at, width, last.length).every((next) => next >= 0 && last[next]) ? 1 : 0,
    );
  }
  const count = (texels) => texels.reduce((sum, on) => sum + on, 0);
  return count(inner) >= count(mask) * LEFT_OVER ? inner : mask;
}

/** Spreads the masked texels' colour (3 channels) over the rest of the box. */
export function grown(colours, mask, width) {
  const seen = Uint8Array.from(mask);
  let edge = [];
  for (let at = 0; at < seen.length; at++) if (seen[at]) edge.push(at);
  while (edge.length > 0) {
    const reached = [];
    for (const at of edge)
      for (const next of around(at, width, seen.length)) {
        if (next < 0 || seen[next]) continue;
        seen[next] = 1;
        colours.copyWithin(next * 3, at * 3, at * 3 + 3);
        reached.push(next);
      }
    edge = reached;
  }
  return colours;
}

/**
 * Widens every picture of the body by STRIP and moves its face there; `stained`: the texels of edge each piece loses;
 * `fringe`: the colour of hair falling over the face, whose pieces stay where they are.
 */
export function giveFaceItsOwnPaint(stained = STAINED, fringe = null) {
  return async (document) => {
    const root = document.getRoot();
    const joints = root.listSkins()[0].listJoints();
    const primitive = root.listMeshes()[0].listPrimitives()[0];
    const indices = primitive.getIndices().getArray();
    const uv = primitive.getAttribute("TEXCOORD_0");
    const spots = new Float32Array(uv.getArray());
    const found = facePieces(indices, faceOf(primitive, joints)).map((triangles) => {
      const vertices = [...new Set(triangles.flatMap((at) => [...indices.slice(at, at + 3)]))];
      const [us, vs] = [vertices.map((vertex) => spots[vertex * 2]), vertices.map((vertex) => spots[vertex * 2 + 1])];
      return {
        triangles,
        vertices,
        left: Math.min(...us),
        right: Math.max(...us),
        top: Math.min(...vs),
        bottom: Math.max(...vs),
      };
    });

    const material = primitive.getMaterial();
    const textures = [
      material.getBaseColorTexture(),
      material.getNormalTexture(),
      material.getMetallicRoughnessTexture(),
      material.getEmissiveTexture(),
    ].filter(Boolean);
    const pictures = await Promise.all(
      textures.map((texture) => sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true })),
    );
    const { width, height } = pictures[0].info;
    if (pictures.some(({ info }) => info.width !== width || info.height !== height))
      throw new Error("The body's pictures differ in size");

    const isFringe = ({ vertices }) => {
      const like = vertices.filter((vertex) => {
        const texel = Math.floor(spots[vertex * 2 + 1] * height) * width + Math.floor(spots[vertex * 2] * width);
        return fringe(hsl(...pictures[0].data.subarray(texel * 3, texel * 3 + 3)));
      });
      return like.length > vertices.length / 2;
    };
    const pieces = fringe ? found.filter((piece) => !isFringe(piece)) : found;

    const scale = width / 2048;
    const margin = Math.ceil(MARGIN * scale);
    const boxes = pieces.map(({ left, right, top, bottom }) => {
      const [x, y] = [Math.floor(left * width) - margin, Math.floor(top * height) - margin];
      return { x, y, width: Math.ceil(right * width) + margin - x, height: Math.ceil(bottom * height) + margin - y };
    });
    const strip = width * STRIP;
    const places = packed(boxes, strip, height);
    if (!places) throw new Error("The face's paint doesn't fit in its strip");

    const masks = pieces.map(({ triangles }, index) => {
      const box = boxes[index];
      const corner = (vertex) => [spots[vertex * 2] * width - box.x, spots[vertex * 2 + 1] * height - box.y];
      const mask = covered(
        triangles.map((at) => [corner(indices[at]), corner(indices[at + 1]), corner(indices[at + 2])]),
        box.width,
        box.height,
      );
      return trimmed(mask, box.width, Math.round(stained * scale));
    });

    for (const [slot, texture] of textures.entries()) {
      const { data } = pictures[slot];
      const layers = boxes.map((box, index) => {
        const colours = Buffer.alloc(box.width * box.height * 3);
        for (let at = 0; at < masks[index].length; at++) {
          if (!masks[index][at]) continue;
          const from = ((box.y + Math.floor(at / box.width)) * width + box.x + (at % box.width)) * 3;
          data.copy(colours, at * 3, from, from + 3);
        }
        return {
          input: grown(colours, masks[index], box.width),
          raw: { width: box.width, height: box.height, channels: 3 },
          left: width + places[index].x,
          top: places[index].y,
        };
      });
      const wide = await sharp(data, { raw: { width, height, channels: 3 } })
        .extend({ right: strip, extendWith: "copy" })
        .raw()
        .toBuffer();
      const image = await sharp(wide, { raw: { width: width + strip, height, channels: 3 } })
        .composite(layers)
        .removeAlpha()
        .png()
        .toBuffer();
      texture.setImage(new Uint8Array(image)).setMimeType("image/png");
    }

    for (let at = 0; at < spots.length; at += 2) spots[at] /= 1 + STRIP;
    for (const [index, { vertices }] of pieces.entries()) {
      const [box, place] = [boxes[index], places[index]];
      for (const vertex of vertices) {
        spots[vertex * 2] += (width + place.x - box.x) / (width + strip);
        spots[vertex * 2 + 1] += (place.y - box.y) / height;
      }
    }
    uv.setArray(spots);
    console.log(`  the face's ${pieces.length} pieces of paint moved to a strip of their own`);
  };
}
