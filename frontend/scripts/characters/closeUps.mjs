// Eyes and lips close up: Meshy gives an iris a dozen texels and lips one flat colour, so each gets a bigger picture of its own.
import sharp from "sharp";
import { STRIP } from "./facePaint.mjs";
import { sharesAt } from "./twinEyes.mjs";

/** One picture, in texels, and the width of face it covers as a share of the figure's height. */
const PATCH = { width: 504, height: 272, covers: 0.0268 };
const LIPS_COVER = 0.046;
const GAP = 4;
/** A flat normal map, and a wet eye: its roughness (green), without metal (blue). */
const FLAT = [128, 128, 255];
const WET = [255, 105, 0];
const DRY = [255, 190, 0];
const GLOSSY = [255, 95, 0];

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The iris as SVG, `r` texels wide each way: a ring, three commas on it and the pupil. */
export function irisPicture(r) {
  const size = r * 2;
  const comma = (turn) =>
    `<g transform="rotate(${turn}) translate(0 ${-r * 0.55})"><circle r="${r * 0.15}"/>
     <path d="M ${-r * 0.15} 0 C ${-r * 0.17} ${-r * 0.22} ${r * 0.06} ${-r * 0.33} ${r * 0.3} ${-r * 0.24}
       C ${r * 0.14} ${-r * 0.2} ${r * 0.1} ${-r * 0.1} ${r * 0.15} 0 Z"/></g>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><radialGradient id="g"><stop offset="0" stop-color="#7a0408"/><stop offset=".45" stop-color="#d3101a"/>
      <stop offset=".8" stop-color="#b80c16"/><stop offset="1" stop-color="#3a0206"/></radialGradient></defs>
    <g transform="translate(${r} ${r})"><circle r="${r}" fill="url(#g)"/>
      <circle r="${r * 0.55}" fill="none" stroke="#2a0104" stroke-width="${r * 0.035}"/>
      <g fill="#0b0002"><circle r="${r * 0.19}"/>${[0, 120, 240].map(comma).join("")}</g>
      <circle r="${r * 0.95}" fill="none" stroke="#160003" stroke-width="${r * 0.1}"/></g></svg>`);
}

/** Rose gold, lit from below like a gem: fine rays out of the pupil and a dark rim. */
export function rosePicture(r) {
  const rays = Array.from({ length: 72 }, (_, index) => {
    const [from, to] = [0.3 + ((index * 7) % 5) * 0.03, 0.72 + ((index * 11) % 7) * 0.03];
    const colour = index % 3 ? "#ffd9a8" : "#a83a34";
    return `<path transform="rotate(${index * 5})" d="M0 ${r * from}V${r * to}" stroke="${colour}" stroke-opacity=".5" stroke-width="${r * 0.022}"/>`;
  }).join("");
  const size = r * 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><radialGradient id="g" cy=".62"><stop offset="0" stop-color="#ffc79a"/><stop offset=".45" stop-color="#e58a78"/>
      <stop offset=".8" stop-color="#bb4a5c"/><stop offset="1" stop-color="#5a1420"/></radialGradient></defs>
    <g transform="translate(${r} ${r})"><circle r="${r}" fill="url(#g)"/>${rays}
      <circle r="${r * 0.31}" fill="#120406"/>
      <circle r="${r * 0.95}" fill="none" stroke="#3a0d14" stroke-width="${r * 0.11}"/></g></svg>`);
}

const IRISES = { sharingan: { picture: irisPicture, glow: 0 }, rose: { picture: rosePicture, glow: 0.22 } };

const bump = (value, wide) => Math.exp(-((value / wide) ** 2));

/**
 * The colour of made-up lips at a place from the mouth's middle, in half widths of the mouth: the line between them
 * dark, the lower one fuller and catching the light. `line`: how high it runs in the middle, and how far it rises at the corners.
 */
export function lipColour([across, up], { colour, line: [middle, corners] }) {
  const above = up - (middle + corners * across * across);
  const base = above > 0 ? 0.86 - 0.12 * bump(above, 0.06) : 1.04 - 0.3 * bump(above + 0.42, 0.14);
  const creases = 1 + 0.035 * Math.sin(across * 74 + Math.sin(across * 23) * 2) * bump(across, 0.7);
  const dark = 1 - 0.62 * bump(above, 0.03);
  const shine =
    0.34 * bump(across - 0.1, 0.34) * bump(above + 0.2, 0.065) +
    0.12 * bump(across + 0.12, 0.2) * bump(above - 0.13, 0.035);
  return colour.map((value) => Math.min(255, value * base * creases * dark + 255 * shine));
}

/** The upper lid's edge at `x`, from its points in order; null outside them. */
export function lidAt(points, x) {
  for (let at = 1; at < points.length; at++) {
    const [[ax, ay], [bx, by]] = [points[at - 1], points[at]];
    if (x >= ax && x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax);
  }
  return null;
}

/**
 * `eyes`: one per eye, all as shares of the figure's height: `x`, `y` (the pupil), `r` (the iris) and `lid`, the
 * upper lid's edge as [x, y] from the pupil; `iris`: which of IRISES. `lips`: { x, y, half, colour, line }, the mouth's
 * middle and half its width (see lipColour): what is red there is painted over. `front`: nothing further forward than
 * this is the face (hair over it).
 */
export function closeUps({ eyes, iris: look, lips, front }) {
  return async (document) => {
    const patches = [
      ...eyes.map((eye) => ({ ...eye, covers: PATCH.covers })),
      ...(lips ? [{ ...lips, covers: LIPS_COVER }] : []),
    ];
    const primitive = document.getRoot().listMeshes()[0].listPrimitives()[0];
    const material = primitive.getMaterial();
    const buffer = primitive.getIndices().getBuffer();
    const indices = Uint32Array.from(primitive.getIndices().getArray());
    const position = primitive.getAttribute("POSITION").getArray();
    const uv = primitive.getAttribute("TEXCOORD_0").getArray();
    let tall = 0;
    for (let at = 1; at < position.length; at += 3) tall = Math.max(tall, position[at]);

    const colour = material.getBaseColorTexture();
    const { data, info } = await sharp(colour.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const stripLeft = width - (width * STRIP) / (1 + STRIP);
    let used = 0;
    for (let at = 0; at < uv.length; at += 2)
      if (uv[at] * width > stripLeft) used = Math.max(used, uv[at + 1] * height);
    const top = height - patches.length * (PATCH.height + GAP);
    if (used + GAP > top) throw new Error(`No room left in the strip for the eyes: ${Math.round(used)} of ${top}`);

    const moved = [];
    const layers = [];
    for (const [index, eye] of patches.entries()) {
      const texel = eye.covers / PATCH.width;
      const place = { left: stripLeft + GAP, top: top + index * (PATCH.height + GAP) };
      // Texels of the patch from a place on the face, seen from the front.
      const toPatch = (vertex) => [
        (position[vertex * 3] / tall - eye.x) / texel + PATCH.width / 2,
        PATCH.height / 2 - (position[vertex * 3 + 1] / tall - eye.y) / texel,
      ];
      const picture = Buffer.alloc(PATCH.width * PATCH.height * 3);
      const depth = new Float32Array(PATCH.width * PATCH.height).fill(-1);
      for (let at = 0; at < indices.length; at += 3) {
        const triangle = [indices[at], indices[at + 1], indices[at + 2]];
        if (triangle.some((vertex) => position[vertex * 3 + 2] / tall > front || position[vertex * 3 + 2] < 0))
          continue;
        const corners = triangle.map(toPatch);
        const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
        if (
          Math.max(...xs) < 0 ||
          Math.min(...xs) > PATCH.width ||
          Math.max(...ys) < 0 ||
          Math.min(...ys) > PATCH.height
        )
          continue;
        const [a, b, c] = corners;
        // Rows run down, so a face turned to the front winds the other way.
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) continue;
        if (corners.every(([x, y]) => x > 2 && x < PATCH.width - 2 && y > 2 && y < PATCH.height - 2))
          moved.push({ at, corners: corners.map(([x, y]) => [(x + place.left) / width, (y + place.top) / height]) });
        for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(PATCH.height, Math.max(...ys) + 1); y++)
          for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(PATCH.width, Math.max(...xs) + 1); x++) {
            const shares = sharesAt(corners, [x + 0.5, y + 0.5]);
            if (!shares || Math.min(...shares) < -0.02) continue;
            const mix = (read) => triangle.reduce((sum, vertex, corner) => sum + read(vertex) * shares[corner], 0);
            const near = mix((vertex) => position[vertex * 3 + 2]);
            const key = y * PATCH.width + x;
            if (near <= depth[key]) continue;
            depth[key] = near;
            const [u, v] = [
              mix((vertex) => uv[vertex * 2]) * width - 0.5,
              mix((vertex) => uv[vertex * 2 + 1]) * height - 0.5,
            ];
            const [left, up] = [Math.floor(u), Math.floor(v)];
            const [fx, fy] = [u - left, v - up];
            for (let channel = 0; channel < 3; channel++) {
              const read = (column, row) => data[(row * width + column) * 3 + channel];
              picture[key * 3 + channel] =
                (read(left, up) * (1 - fx) + read(left + 1, up) * fx) * (1 - fy) +
                (read(left, up + 1) * (1 - fx) + read(left + 1, up + 1) * fx) * fy;
            }
          }
      }
      const wet = Buffer.alloc(PATCH.width * PATCH.height * 3);
      const glow = Buffer.alloc(PATCH.width * PATCH.height * 3);
      const layer = { place, picture, wet, glow };
      if (eye === patches[eyes.length]) paintLips(layer, eye, texel);
      else await paintIris(layer, eye, texel, IRISES[look]);
      layers.push(layer);
    }

    const raw = { width: PATCH.width, height: PATCH.height, channels: 3 };
    const flat = await sharp({ create: { ...raw, background: { r: FLAT[0], g: FLAT[1], b: FLAT[2] } } })
      .raw()
      .toBuffer();
    const slots = [
      [colour, ({ picture }) => picture],
      [material.getNormalTexture(), () => flat],
      [material.getMetallicRoughnessTexture(), ({ wet }) => wet],
      [material.getEmissiveTexture(), ({ glow }) => glow],
    ];
    for (const [texture, of] of slots) {
      if (!texture) continue;
      const image = await sharp(texture.getImage())
        .removeAlpha()
        .composite(layers.map((layer) => ({ input: of(layer), raw, left: layer.place.left, top: layer.place.top })))
        .png()
        .toBuffer();
      texture.setImage(new Uint8Array(image)).setMimeType("image/png");
    }

    // The eyes' triangles take corners of their own, so the skin round them keeps its paint.
    const count = position.length / 3;
    const copies = [];
    const spots = [];
    for (const { at, corners } of moved)
      for (const corner of [0, 1, 2]) {
        copies.push(indices[at + corner]);
        spots.push(corners[corner]);
        indices[at + corner] = count + copies.length - 1;
      }
    for (const semantic of primitive.listSemantics()) {
      const attribute = primitive.getAttribute(semantic);
      const size = attribute.getElementSize();
      const old = attribute.getArray();
      const grown = new old.constructor((count + copies.length) * size);
      grown.set(old);
      copies.forEach((vertex, index) => {
        for (let part = 0; part < size; part++) {
          const value = semantic === "TEXCOORD_0" ? spots[index][part] : old[vertex * size + part];
          grown[(count + index) * size + part] = value;
        }
      });
      attribute.setArray(grown);
    }
    primitive.setIndices(document.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer));
    console.log(`  eyes and lips close up, over ${moved.length} triangles`);
  };
}

async function paintIris({ picture, wet, glow }, eye, texel, look) {
  const r = Math.round(eye.r / texel);
  const iris = await sharp(look.picture(r)).ensureAlpha().raw().toBuffer();
  for (let key = 0; key < PATCH.width * PATCH.height; key++) {
    const [x, y] = [(key % PATCH.width) - PATCH.width / 2, Math.floor(key / PATCH.width) - PATCH.height / 2];
    const lid = lidAt(eye.lid, x * texel);
    // Below the lid's edge, in texels; its shadow falls on the top of the iris.
    const below = lid === null ? -1 : y + lid / texel;
    const open = smooth(0, 5, below);
    const inside = open * (1 - smooth(r - 3, r, Math.hypot(x, y)));
    DRY.forEach((dry, channel) => (wet[key * 3 + channel] = dry + (WET[channel] - dry) * inside));
    if (inside <= 0) continue;
    const from = ((Math.floor(y) + r) * r * 2 + Math.floor(x) + r) * 4;
    const lit = 0.45 + 0.55 * smooth(0, r * 0.55, below);
    const glint = 1 - smooth(r * 0.09, r * 0.14, Math.hypot(x + r * 0.32, y + r * 0.3));
    for (let channel = 0; channel < 3; channel++) {
      const drawn = iris[from + channel] * lit * (1 - glint) + 245 * glint;
      picture[key * 3 + channel] = picture[key * 3 + channel] * (1 - inside) + drawn * inside;
      glow[key * 3 + channel] = iris[from + channel] * inside * look.glow;
    }
  }
}

function paintLips({ picture, wet }, lips, texel) {
  const half = lips.half / texel;
  for (let key = 0; key < PATCH.width * PATCH.height; key++) {
    const [red, green, blue] = [0, 1, 2].map((channel) => picture[key * 3 + channel]);
    const place = [(key % PATCH.width) - PATCH.width / 2, PATCH.height / 2 - Math.floor(key / PATCH.width)].map(
      (at) => at / half,
    );
    // What Meshy painted red is lip; the soft edge of it blends into the skin.
    const share =
      Math.hypot(place[0], place[1] * 1.6) < 1.15
        ? smooth(0.3, 0.62, (red - (green + blue) / 2) / Math.max(1, red))
        : 0;
    DRY.forEach((dry, channel) => (wet[key * 3 + channel] = dry + (GLOSSY[channel] - dry) * share));
    if (share <= 0) continue;
    lipColour(place, lips).forEach((value, channel) => {
      picture[key * 3 + channel] = picture[key * 3 + channel] * (1 - share) + value * share;
    });
  }
}
