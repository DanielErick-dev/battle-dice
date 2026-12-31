import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  LatheGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const FLUTES = 20;
/** Facets across one flute, and rings up the shaft. */
const ACROSS = 8;
const RINGS = 22;
/** Shares of the shaft's radius: how deep a flute is cut, how much slimmer the top is than the foot. */
const DEPTH = 0.1;
const TAPER = 0.16;
/** Share of the height each end keeps round, its flutes closing in a curve. */
const COLLAR = 0.05;

/** How far a point round the shaft lies from its axis, `turn` and `up` both 0 to 1, as a share of its radius at the foot. */
export function flutedRadius(turn: number, up: number): number {
  const across = (((turn * FLUTES) % 1) + 1) % 1;
  // A round-bottomed groove with a narrow ridge left between it and the next.
  const groove = Math.sqrt(Math.max(0, 1 - ((across - 0.5) / 0.46) ** 2));
  const open = Math.sqrt(Math.min(1, Math.max(0, Math.min(up, 1 - up) - COLLAR / 2) / COLLAR));
  // Entasis: it swells a touch before it narrows, or it would look hollow.
  const girth = 1 - TAPER * up ** 1.8;
  return girth * (1 - DEPTH * groove * open);
}

/** A column `height` tall standing on the origin: white marble, and the gold round its foot and neck. */
export function columnGeometries(height: number, radius: number): { marble: BufferGeometry; gold: BufferGeometry } {
  const base = radius * 0.95;
  const capital = radius * 1.25;
  const top = radius * (1 - TAPER);
  const shaft = flutedShaft(height - base - capital, radius).translate(0, base, 0);
  const foot = turned([
    [0, 0],
    [1.5, 0],
    [1.5, 0.3],
    [1.36, 0.34],
    [1.42, 0.48],
    [1.36, 0.6],
    [1.14, 0.66],
    [1.12, 0.74],
    [1.2, 0.84],
    [1.1, 0.95],
  ]).scale(radius, radius, radius);
  const cap = turned([
    [0.98, 0],
    [1.06, 0.14],
    [1.3, 0.42],
    [1.42, 0.62],
    [1.42, 0.72],
    [1.56, 0.76],
    [1.56, 1.1],
    [0, 1.1],
  ])
    .scale(top, top, top)
    .translate(0, height - capital, 0);
  const rings = [base * 1.02, height - capital * 1.04].map((y, index) => {
    const wide = index ? top * 1.02 : radius * 1.06;
    return turned([
      [0.98, -0.07],
      [1.06, -0.05],
      [1.09, 0],
      [1.06, 0.05],
      [0.98, 0.07],
    ])
      .scale(wide, wide, wide)
      .translate(0, y, 0);
  });
  const scrolls = [0, 1, 2, 3].map((corner) =>
    scroll(top)
      .scale(corner % 2 ? -1 : 1, 1, 1)
      .translate(0, height - capital * 0.62, top * 1.36)
      .rotateY(corner < 2 ? 0 : Math.PI),
  );
  return { marble: joined([shaft, foot, cap]), gold: joined([...rings, ...scrolls]) };
}

function flutedShaft(height: number, radius: number): BufferGeometry {
  const sides = FLUTES * ACROSS;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let ring = 0; ring <= RINGS; ring++) {
    // Closer together at the ends, where the flutes close.
    const up = 0.5 - 0.5 * Math.cos((ring / RINGS) * Math.PI);
    for (let side = 0; side <= sides; side++) {
      const turn = side / sides;
      const out = radius * flutedRadius(turn, up);
      positions.push(Math.sin(turn * Math.PI * 2) * out, up * height, Math.cos(turn * Math.PI * 2) * out);
      uvs.push(turn, up * 2);
      if (ring === RINGS || side === sides) continue;
      const at = ring * (sides + 1) + side;
      indices.push(at, at + 1, at + sides + 1, at + 1, at + sides + 2, at + sides + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** A shape turned on a lathe, its profile given as [out, up]. */
export function turned(profile: readonly (readonly [number, number])[], sides = 48): BufferGeometry {
  return new LatheGeometry(
    profile.map(([out, up]) => new Vector2(out, up)),
    sides,
  );
}

/** One of an Ionic capital's scrolls, winding in from the left. */
function scroll(radius: number): BufferGeometry {
  const points = Array.from({ length: 34 }, (_, index) => {
    const through = index / 33;
    const angle = Math.PI / 2 - through * Math.PI * 4.4;
    const reach = radius * (0.5 * (1 - through) + 0.05);
    return new Vector3(radius * 1.2 + Math.cos(angle) * reach, Math.sin(angle) * reach, 0);
  });
  points.unshift(new Vector3(0, radius * 0.46, 0));
  return new TubeGeometry(new CatmullRomCurve3(points), 90, radius * 0.075, 6);
}

export function joined(parts: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return whole;
}
