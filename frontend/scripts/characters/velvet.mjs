// Dyes the near-black velvet Meshy paints, embroiders runes round a skirt's hem and gives what is magic its own light.
import sharp from "sharp";
import { roundFrom } from "./coat.mjs";
import { bindPlace } from "./hair.mjs";
import { sharesAt } from "./twinEyes.mjs";

/** Texels painted past a triangle's edge, so no seam shows the old colour. */
const PAST = 2;
/** Meshy's velvet: hardly any light, and what there is is red. */
const isDark = ([r, g, b]) => r < 105 && g < r * 0.55 && b < r * 0.95 && r + g + b < 170;

/** Skin's colour, which Meshy also leaves on a lock of hair here and there. */
const isPale = ([r, g, b]) => r > 95 && g > r * 0.45 && b > r * 0.35;

/** Further than this from the middle (metres), over the shoulders, all is hair. */
const BESIDE = 0.13;
/** Nearer the middle than this (metres) may be her face. */
const FACE = 0.07;

const at = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** How brightly a texel shines, 0 to 1: the fire of the skirt's discs, or the rose light of the signs on her skin. */
export function magic([r, g, b], onCloth) {
  return onCloth ? at(r - b, 70, 130) * at(r, 140, 200) : at(r - g, 62, 95) * at(r, 195, 225) * at(b, 95, 120);
}

/** One rune's box of the band, 100 wide and 100 tall: discs, moons, triangles and stars in turn, between two lines. */
const RUNES = [
  '<circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="12"/><circle cx="50" cy="50" r="3"/>',
  '<path d="M62 28 A24 24 0 1 0 62 72 A18 18 0 1 1 62 28Z"/><circle cx="68" cy="50" r="3"/>',
  '<path d="M50 24 L74 68 H26Z"/><path d="M50 78 V40 M38 58 H62"/>',
  '<path d="M50 22 L56 44 L78 50 L56 56 L50 78 L44 56 L22 50 L44 44Z"/><circle cx="50" cy="50" r="30"/>',
];
const RUNE_TEXELS = 128;

async function band(repeats) {
  const runes = Array.from(
    { length: repeats },
    (_, index) => `<g transform="translate(${index * 100} 0)">${RUNES[index % RUNES.length]}</g>`,
  ).join("");
  const width = repeats * 100;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100" width="${repeats * RUNE_TEXELS}" height="${RUNE_TEXELS}">
    <rect width="${width}" height="100" fill="black"/>
    <g fill="none" stroke="white" stroke-width="4.5">${runes}<path stroke-width="5" d="M0 5H${width} M0 95H${width}"/><path stroke-width="2" d="M0 13H${width} M0 87H${width}"/></g></svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  return (across, up) => {
    const x = Math.min(info.width - 1, Math.floor(at(across, 0, 1) * info.width));
    const y = Math.min(info.height - 1, Math.floor((1 - at(up, 0, 1)) * info.height));
    return data[y * info.width + x] / 255;
  };
}

/**
 * `waist`: { from, edge }, over which height the skirt is told by the way round alone (see openSkirt.mjs);
 * `shoulders`: { from, across, skin }, over which height, and further than `across` metres out, what red the hair left on
 * the skin is painted over;
 * `hair`: the colour skin left on the locks is painted over with;
 * `below`: only under this share of the figure's height is anything dyed; `skirt` and `legs`: their velvet's colours;
 * `hem`: { from, to, runes, gold }, the embroidered band's heights, how many runes go round and their colour.
 */
export function dyeVelvet({ below, waist, shoulders, hair, skirt, legs, hem }) {
  return async (document) => {
    const root = document.getRoot();
    const names = root
      .listSkins()[0]
      .listJoints()
      .map((joint) => joint.getName());
    const primitive = root.listMeshes()[0].listPrimitives()[0];
    const indices = primitive.getIndices().getArray();
    const [spots, normals, uv] = ["POSITION", "NORMAL", "TEXCOORD_0"].map((name) =>
      primitive.getAttribute(name).getArray(),
    );
    const [bones, weights] = ["JOINTS_0", "WEIGHTS_0"].map((name) => primitive.getAttribute(name));
    let tall = 0;
    for (let spot = 1; spot < spots.length; spot += 3) tall = Math.max(tall, spots[spot]);
    const heldBy = (vertex, kind) => {
      const shares = weights.getElement(vertex, []);
      return bones
        .getElement(vertex, [])
        .reduce((sum, joint, slot) => sum + (kind.test(names[joint]) ? shares[slot] : 0), 0);
    };
    const skin = root.listSkins()[0];
    const hips = names.findIndex((name) => name.endsWith("Hips"));
    const axis = bindPlace(skin.getInverseBindMatrices().getArray(), hips)[2];
    const material = primitive.getMaterial();
    const texture = material.getBaseColorTexture();
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const before = Buffer.from(data);
    const light = Buffer.alloc(data.length);
    const stitches = await band(hem.runes);
    const claimed = new Float32Array(width * height).fill(Infinity);

    for (let face = 0; face < indices.length; face += 3) {
      const corners = [indices[face], indices[face + 1], indices[face + 2]];
      const middle = corners.reduce((sum, vertex) => sum + spots[vertex * 3 + 1], 0) / 3 / tall;
      const beside = middle > below.skin && Math.abs(spots[corners[0] * 3]) > BESIDE;
      const lock =
        beside || corners.every((vertex) => Math.abs(spots[vertex * 3]) > FACE && heldBy(vertex, /Hair_|Crown/) > 0.9);
      if (!lock && (middle > below.skin || heldBy(corners[0], /Hair_|Head/) > 0.3)) continue;
      const around = roundFrom(0, spots[corners[0] * 3], spots[corners[0] * 3 + 2] - axis);
      const waisted = middle > waist.from && Math.min(around, 1 - around) > waist.edge;
      const [away, ahead] = [spots[corners[0] * 3], spots[corners[0] * 3 + 2] - axis];
      const inner = away * normals[corners[0] * 3] + ahead * normals[corners[0] * 3 + 2] < 0;
      const onCloth = waisted || heldBy(corners[0], /Coat_/) > 0.5;
      const bare = middle > shoulders.from && corners.every((vertex) => Math.abs(spots[vertex * 3]) > shoulders.across);
      const flat = corners.map((vertex) => [uv[vertex * 2] * width, uv[vertex * 2 + 1] * height]);
      const [us, vs] = [flat.map(([u]) => u), flat.map(([, v]) => v)];
      const rounds = corners.map((vertex) => roundFrom(Math.PI, spots[vertex * 3], spots[vertex * 3 + 2]));
      // The faces across the front, where the way round starts again, have no hem.
      const banded = onCloth && middle < hem.to + 0.01 && Math.max(...rounds) - Math.min(...rounds) < 0.5;
      for (
        let row = Math.max(0, Math.floor(Math.min(...vs)) - PAST);
        row < Math.min(height, Math.max(...vs) + PAST);
        row++
      )
        for (
          let column = Math.max(0, Math.floor(Math.min(...us)) - PAST);
          column < Math.min(width, Math.max(...us) + PAST);
          column++
        ) {
          const shares = sharesAt(flat, [column + 0.5, row + 0.5]);
          if (!shares) continue;
          // Measured in the triangle's own shares, so a sliver would reach far: held to the texels around it.
          const outside = Math.max(0, -Math.min(...shares));
          const key = row * width + column;
          // A lock keeps to its own texels: the ones past its edge may be a scrap of her face.
          if (outside >= claimed[key] || outside > (lock ? 0.02 : 0.6)) continue;
          claimed[key] = outside;
          const texel = key * 3;
          const old = [before[texel], before[texel + 1], before[texel + 2]];
          let colour = old;
          let glow = old.map((value) => value * magic(old, onCloth));
          if (lock) {
            colour = isPale(old) ? hair : old;
            glow = [0, 0, 0];
          } else if (bare && old[0] < 175 && old[0] > old[1] * 1.7) {
            colour = shoulders.skin;
            glow = [0, 0, 0];
          } else if (middle < below.velvet && isDark(old)) {
            const wine = old[2] > old[0] * 0.42 && old[0] > 38;
            const lining = onCloth && inner;
            const dye = onCloth && !lining ? skirt : legs;
            const fold = Math.min(1.9, Math.max(0.55, ((old[0] + 6) / (wine ? 66 : 40)) ** 0.75));
            colour = dye.map((value) => value * fold);
            if (banded && !lining) {
              const up =
                corners.reduce((sum, vertex, corner) => sum + spots[vertex * 3 + 1] * shares[corner], 0) / tall;
              const across = rounds.reduce((sum, value, corner) => sum + value * shares[corner], 0);
              const thread = up > hem.from && up < hem.to ? stitches(across, at(up, hem.from, hem.to)) : 0;
              colour = colour.map((value, part) => value * (1 - thread) + hem.gold[part] * thread);
              glow = hem.gold.map((value) => value * thread * 0.55);
            }
          }
          for (const part of [0, 1, 2]) {
            data[texel + part] = Math.min(255, Math.round(colour[part]));
            light[texel + part] = Math.min(255, Math.round(glow[part]));
          }
        }
    }
    const raw = { width, height, channels: 3 };
    texture.setImage(new Uint8Array(await sharp(data, { raw }).png().toBuffer())).setMimeType("image/png");
    const shining = document
      .createTexture("magic")
      .setImage(new Uint8Array(await sharp(light, { raw }).png().toBuffer()))
      .setMimeType("image/png");
    material.setEmissiveTexture(shining).setEmissiveFactor([1, 1, 1]);
    material.getEmissiveTextureInfo().setTexCoord(material.getBaseColorTextureInfo().getTexCoord());
  };
}
