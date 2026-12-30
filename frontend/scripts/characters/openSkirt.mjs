// A skirt open over legs that show: which surface is skirt and which is leg, where a remesh fused the two.
import { bindPlace } from "./hair.mjs";

/** Below this share of the height there are only shoes; above SOLID the skirt and the hips in it are one surface. */
const SHOES = 0.12;
const SOLID = 0.515;
/** Only from here up do the two run fused; lower, what has no lining near it is a leg, if no further from its bone than this. */
const FUSED = 0.35;
const LEG = 0.1;
/** Where the two are fused, the skirt's front edge on the leg: how far ahead of the leg's bone (1 is straight ahead), low and high up. */
const AHEAD = [0.9, 0.955];
/** Cells round each leg: a share of the height, and an angle. */
const LEVEL = 0.005;
const TURNS = 48;
/** How far apart, in metres, a cloth's two sides may lie, and a leg from the lining over it. */
const CLOTH = 0.05;
const ROOM = 0.25;
/** The leg given back under a fused stretch: this much thinner than the skirt over it. */
const UNDER = 0.9;
/** The top of her boots. */
const BOOTS = 0.235;

/** How far round the front edge runs at `up`: 0 at the hem, 1 at the top, and on past it. */
export const edgeOf = ([low, high], up) => low + (high - low) * up;

/** 1 for cloth, -1 for a leg, 0 unsure; `inside`, `outside`: whether a lining lies just inside or outside this spot. */
export function sideOf({ facing, inside, outside, beyondEdge }) {
  if (facing < -0.1) return 1;
  if (facing < 0.25) return 0;
  if (inside) return 1;
  if (outside) return -1;
  return beyondEdge ? 1 : -1;
}

/** `edgeAt`: a vertex's front edge, as a share of the way round. */
export function partSkirt({ places, normals, matrices, names, tall, edgeAt }) {
  const count = places.length / 3;
  const place = (end) =>
    bindPlace(
      matrices,
      names.findIndex((name) => name.endsWith(end)),
    );
  const legs = ["Left", "Right"].map((side) => ["UpLeg", "Leg", "Foot"].map((part) => place(side + part)));
  const middle = place("Hips")[2];
  const seen = Array.from({ length: count }, (_, vertex) => {
    const at = [0, 1, 2].map((axis) => places[vertex * 3 + axis]);
    const spots = legs.map(([hip, knee, ankle], leg) => {
      const [above, below] = at[1] > knee[1] ? [hip, knee] : [knee, ankle];
      const share = Math.max(0, (above[1] - at[1]) / (above[1] - below[1]));
      const axis = [0, 2].map((way) => above[way] + (below[way] - above[way]) * share);
      const out = [at[0] - axis[0], at[2] - axis[1]];
      const off = Math.hypot(...out) || 1e-6;
      return {
        leg,
        axis,
        off,
        ahead: out[1] / off,
        outer: out[0] * (leg === 0 ? 1 : -1) > 0,
        facing: (out[0] * normals[vertex * 3] + out[1] * normals[vertex * 3 + 2]) / off,
        turn: Math.floor((Math.atan2(out[1], out[0]) / (2 * Math.PI) + 0.5) * TURNS) % TURNS,
      };
    });
    const near = spots[0].off < spots[1].off ? spots[0] : spots[1];
    return { ...near, level: Math.floor(at[1] / tall / LEVEL) };
  });
  const linings = new Map();
  const cell = ({ leg, level, turn }) => `${leg},${level},${turn}`;
  for (const spot of seen) {
    if (spot.facing > -0.2) continue;
    if (!linings.has(cell(spot))) linings.set(cell(spot), []);
    linings.get(cell(spot)).push(spot.off);
  }
  const fused = new Uint8Array(count);
  const side = Int8Array.from(seen, (spot, vertex) => {
    const height = places[vertex * 3 + 1] / tall;
    if (height < SHOES) return -1;
    const round = Math.abs(Math.atan2(places[vertex * 3], places[vertex * 3 + 2] - middle)) / (2 * Math.PI);
    if (height > SOLID) return round > edgeAt(vertex) + 0.004 ? 1 : round < edgeAt(vertex) - 0.004 ? -1 : 0;
    const near = [-1, 0, 1].flatMap((up) =>
      [-1, 0, 1].flatMap(
        (on) => linings.get(cell({ ...spot, level: spot.level + up, turn: (spot.turn + on + TURNS) % TURNS })) ?? [],
      ),
    );
    const inside = near.some((off) => off < spot.off && off > spot.off - CLOTH);
    const outside = near.some((off) => off > spot.off && off < spot.off + ROOM);
    const beyondEdge =
      height > FUSED &&
      (spot.outer
        ? spot.ahead < AHEAD[0] + (AHEAD[1] - AHEAD[0]) * Math.max(0, (height - 0.46) / 0.05)
        : spot.ahead < -0.3);
    if (height < FUSED && !inside && !outside && spot.off > LEG) return 0;
    if (spot.facing > 0 && !inside && !outside && beyondEdge) fused[vertex] = 1;
    return sideOf({ facing: spot.facing, inside, outside, beyondEdge });
  });

  const spotAt = (height, wanted, test) => {
    const found = seen.findIndex(
      (spot, vertex) => side[vertex] === wanted && spot.level === Math.round(height / LEVEL) && test(spot),
    );
    if (found < 0) throw new Error(`No clean spot of paint at ${height} of the height`);
    return found;
  };
  const inwards = ({ outer, ahead, facing }) => !outer && Math.abs(ahead) < 0.4 && facing > 0.7;
  const [leather, shoe, lining, velvet] = [
    spotAt(0.38, -1, inwards),
    spotAt(0.17, -1, inwards),
    spotAt(0.36, 1, ({ facing, ahead }) => facing < -0.8 && ahead < -0.7),
    spotAt(0.3, 1, ({ facing, ahead }) => facing > 0.8 && ahead < -0.8),
  ];
  /** A vertex whose spot of paint suits a patch next to `vertex`, of cloth or of leg. */
  const paint = (vertex, onCloth) => {
    if (onCloth) return seen[vertex].facing < 0.4 ? lining : velvet;
    return places[vertex * 3 + 1] / tall < BOOTS ? shoe : leather;
  };
  // A leg's own girth, level by level, off its bare inner side.
  const girths = new Map();
  seen.forEach(({ outer, facing, level, off }, vertex) => {
    if (outer || facing < 0.6 || side[vertex] !== -1) return;
    if (!girths.has(level)) girths.set(level, []);
    girths.get(level).push(off);
  });
  for (const [level, offs] of girths) girths.set(level, offs.sort((a, b) => a - b)[Math.floor(offs.length / 2)]);

  /** Copies the fused stretches of skirt as leg, a little thinner, painted flat. */
  const lineLegs = (document, primitive, [joints, weights, normalized], isCloth) => {
    const uv = primitive.getAttribute("TEXCOORD_0").getArray();
    const indices = primitive.getIndices().getArray();
    const copies = new Map();
    const faces = [];
    for (let at = 0; at < indices.length; at += 3) {
      const corners = [...indices.slice(at, at + 3)];
      if (!corners.every((vertex) => vertex < count && fused[vertex] && isCloth(vertex))) continue;
      for (const vertex of corners) if (!copies.has(vertex)) copies.set(vertex, copies.size);
      faces.push(...corners.map((vertex) => copies.get(vertex)));
    }
    const first = primitive.getAttribute("POSITION").getCount();
    const share = normalized ? { 1: 255, 2: 65535 }[weights.BYTES_PER_ELEMENT] : 1;
    const values = {
      POSITION: (vertex) => {
        const { axis, off, level } = seen[vertex];
        const thin = Math.min(UNDER, ((girths.get(level) ?? off) / off) * UNDER);
        return [0, 1]
          .map((way) => axis[way] + (places[vertex * 3 + way * 2] - axis[way]) * thin)
          .toSpliced(1, 0, places[vertex * 3 + 1]);
      },
      // Round, without the skirt's trim and folds.
      NORMAL: (vertex) => {
        const { axis, off } = seen[vertex];
        return [(places[vertex * 3] - axis[0]) / off, 0, (places[vertex * 3 + 2] - axis[1]) / off];
      },
      TEXCOORD_0: () => [uv[leather * 2], uv[leather * 2 + 1]],
      JOINTS_0: (vertex) => [...joints.slice(vertex * 4, vertex * 4 + 4)],
      WEIGHTS_0: (vertex) => [...weights.slice(vertex * 4, vertex * 4 + 4)].map((value) => value / share),
    };
    for (const name of primitive.listSemantics()) {
      const attribute = primitive.getAttribute(name);
      const size = attribute.getElementSize();
      const from = attribute.getArray();
      const grown = new from.constructor(from.length + copies.size * size);
      grown.set(from);
      for (const [vertex, copy] of copies)
        grown.set(values[name]?.(vertex) ?? from.slice(vertex * size, vertex * size + size), (first + copy) * size);
      attribute.setArray(grown);
    }
    primitive.getIndices().setArray(Uint32Array.from([...indices, ...faces.map((copy) => first + copy)]));
    return faces.length / 3;
  };
  return { side, paint, lineLegs };
}
