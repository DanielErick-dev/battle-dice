import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { seededRandom, type RandomSource } from "@/game/domain/core/random";
import { TILE_SIZE } from "@/features/shared/board/boardLayout";

/** Rings up each spike and corners round it: few enough to look hammered, not turned. */
const RINGS = 9;
const SIDES = 7;
/** Spikes stand this far from the middle, clear of whoever is on the tile, up to the slab's edge. */
const NEAREST = TILE_SIZE * 0.17;
const FARTHEST = TILE_SIZE * 0.4;
const SPIKES = 13;
/** Broken stone heaped round each foot. */
const CHIPS = 6;

export interface Spike {
  x: number;
  z: number;
  height: number;
  radius: number;
  /** Which way it leans, and how far (radians). */
  way: number;
  lean: number;
}

/** Where the spikes break through: scattered, tall and short, never on top of one another nor under the figure. */
export function spikeSpots(random: RandomSource): Spike[] {
  const spots: Spike[] = [];
  for (let attempt = 0; attempt < 600 && spots.length < SPIKES; attempt++) {
    const angle = random() * Math.PI * 2;
    const out = NEAREST + (FARTHEST - NEAREST) * Math.sqrt(random());
    const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
    const tall = random() ** 1.6;
    const radius = 0.045 + tall * 0.05;
    if (spots.some((other) => Math.hypot(other.x - x, other.z - z) < 0.13 + other.radius + radius)) continue;
    // Splayed outwards, as if the ground had burst.
    spots.push({
      x,
      z,
      height: 0.3 + tall * 0.55,
      radius,
      way: angle + (random() - 0.5) * 1.6,
      lean: 0.06 + random() * 0.3,
    });
  }
  return spots;
}

interface Mesh {
  positions: number[];
  colors: number[];
  indices: number[];
}

const [SOOT, IRON, RUST, EDGE, BLOOD] = ["#241c18", "#8b827c", "#8a4420", "#cfc6be", "#5a0808"].map(
  (hex) => new Color(hex),
) as [Color, Color, Color, Color, Color];

/** Hammered iron spikes, 1:1 in metres and y = 0 at the ground: sooty at the foot, rusted, dried blood on the tips. */
export function spikeBed(seed = 31): BufferGeometry {
  const random = seededRandom(seed);
  const mesh: Mesh = { positions: [], colors: [], indices: [] };
  for (const spike of spikeSpots(random)) addSpike(mesh, spike, random);
  return build(mesh);
}

/** The stone the spikes broke through, lying round each foot. */
export function spikeRubble(seed = 31): BufferGeometry {
  const random = seededRandom(seed);
  const spots = spikeSpots(random);
  const mesh: Mesh = { positions: [], colors: [], indices: [] };
  for (const { x, z, radius } of spots) {
    for (let chip = 0; chip < CHIPS; chip++) {
      const angle = ((chip + random() * 0.8) / CHIPS) * Math.PI * 2;
      const out = radius * (1.1 + random() * 0.9);
      addChip(mesh, x + Math.cos(angle) * out, z + Math.sin(angle) * out, 0.022 + random() * 0.035, random);
    }
  }
  return build(mesh);
}

function addSpike(mesh: Mesh, { x, z, height, radius, way, lean }: Spike, random: RandomSource): void {
  const first = mesh.positions.length / 3;
  const facets = Array.from({ length: SIDES }, () => 0.78 + random() * 0.44);
  const bend = (random() - 0.5) * 0.12;
  const twist = (random() - 0.5) * 1.6;
  // Its foot goes well under the ground: sprung, it must not come out of it.
  const foot = -height * 0.9;
  for (let ring = 0; ring <= RINGS; ring++) {
    const t = ring / RINGS;
    const y = foot + (height - foot) * t;
    const up = Math.max(0, y / height);
    // Thick most of the way, then drawn to a point.
    const thick = radius * (1 - 0.35 * up) * Math.min(1, (1 - up) * 3.2 + 0.03) * (0.92 + random() * 0.16);
    const off = Math.tan(lean) * y + bend * up * up;
    const [cx, cz] = [x + Math.cos(way) * off, z + Math.sin(way) * off];
    for (let side = 0; side < SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2 + twist * t;
      const reach = thick * facets[side]!;
      mesh.positions.push(cx + Math.cos(angle) * reach, y, cz + Math.sin(angle) * reach);
      const worn = random();
      const colour = SOOT.clone().lerp(IRON, Math.min(1, up * 2.2));
      if (worn > 0.45) colour.lerp(RUST, (worn - 0.45) * 1.5 * (1 - up * 0.6));
      else if (worn < 0.14) colour.lerp(EDGE, 0.55 * up);
      colour.lerp(BLOOD, Math.max(0, Math.min(1, (up - 0.58 + (random() - 0.5) * 0.24) * 5)) * 0.88);
      mesh.colors.push(colour.r, colour.g, colour.b);
    }
  }
  for (let ring = 0; ring < RINGS; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const [here, next] = [first + ring * SIDES + side, first + ring * SIDES + ((side + 1) % SIDES)];
      mesh.indices.push(here, here + SIDES, next, next, here + SIDES, next + SIDES);
    }
  }
}

/** A splinter of stone: a squashed box with every corner knocked about. */
function addChip(mesh: Mesh, x: number, z: number, size: number, random: RandomSource): void {
  const first = mesh.positions.length / 3;
  const turn = random() * Math.PI;
  const shade = 0.05 + random() * 0.05;
  for (let corner = 0; corner < 8; corner++) {
    const wide = (corner & 1 ? 1 : -1) * size * (0.6 + random() * 0.7);
    const deep = (corner & 2 ? 1 : -1) * size * (0.5 + random() * 0.6);
    const high = corner & 4 ? size * (0.5 + random() * 0.8) : -size * 0.4;
    mesh.positions.push(
      x + wide * Math.cos(turn) - deep * Math.sin(turn),
      high,
      z + wide * Math.sin(turn) + deep * Math.cos(turn),
    );
    mesh.colors.push(shade, shade * 0.78, shade * 0.64);
  }
  const faces = [
    [4, 6, 7, 5],
    [0, 4, 5, 1],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 5, 7, 3],
  ] as const;
  for (const [a, b, c, d] of faces) mesh.indices.push(first + a, first + b, first + c, first + a, first + c, first + d);
}

function build({ positions, colors, indices }: Mesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
