import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { smoothstepBetween } from "@/features/characters/shared/easing";
import { noise } from "@/features/match/scene/environment/island/terrainNoise";

const [ROUND, ALONG, RINGS] = [120, 130, 10];
/** Half as wide as it is long and tall enough to sit on: length 1, along X. */
const RADIUS = 0.13;

const BARK = [new Color("#2b2119"), new Color("#6b5540")] as const;
const MOSS = new Color("#4d5c2a");
const HEARTWOOD = [new Color("#a07a4c"), new Color("#6e4e2e")] as const;

/** Noise that meets itself round the trunk. */
function around(turn: number, along: number, fine: number, stretch: number): number {
  return noise(Math.cos(turn) * fine + along * stretch + 50, Math.sin(turn) * fine + along * stretch * 0.37 + 50);
}

/** A sawn trunk lying on its side, 1 long: plates of bark split by furrows, moss on top, rings at its cuts. */
export function fallenLog(): BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const tint = new Color();
  const add = (x: number, y: number, z: number) => {
    positions.push(x, y, z);
    colours.push(tint.r, tint.g, tint.b);
    return positions.length / 3 - 1;
  };
  /** Its radius there and how deep in a furrow (0 to 1). */
  const bark = (turn: number, x: number) => {
    const plates = around(turn, x, 5.5, 3.2) * 0.5 + around(turn, x + 7, 13, 8) * 0.32 + around(turn, x, 26, 22) * 0.18;
    const furrow = smoothstepBetween(0.16, 0, Math.abs(plates - 0.5));
    const swell = (around(turn, x, 0.9, 1.6) - 0.5) * 0.24;
    const knot = Math.exp(-(((x - 0.17) / 0.05) ** 2) - ((Math.cos(turn - 1.1) - 1) / 0.05) ** 2) * 0.22;
    return { radius: RADIUS * (1 + swell + knot - furrow * 0.11), furrow };
  };
  const strip = (rows: number, row: (at: number, turn: number) => number, flip: boolean) => {
    let last: number[] | null = null;
    for (let step = 0; step <= rows; step++) {
      const now = Array.from({ length: ROUND + 1 }, (_, side) => row(step / rows, (side / ROUND) * Math.PI * 2));
      const before = last;
      if (before) {
        for (let side = 0; side < ROUND; side++) {
          const [a, b, c, d] = [before[side]!, before[side + 1]!, now[side]!, now[side + 1]!];
          index.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
        }
      }
      last = now;
    }
  };
  strip(
    ALONG,
    (share, turn) => {
      const x = share - 0.5;
      const { radius, furrow } = bark(turn, x);
      const mossy = smoothstepBetween(0.35, 0.9, Math.sin(turn)) * smoothstepBetween(0.45, 0.62, around(turn, x, 3, 4));
      tint
        .copy(BARK[1])
        .lerp(BARK[0], Math.min(1, furrow * 0.9 + around(turn, x, 9, 9) * 0.45))
        .lerp(MOSS, mossy * 0.75);
      return add(x, Math.sin(turn) * radius, Math.cos(turn) * radius);
    },
    false,
  );
  for (const end of [-1, 1]) {
    strip(
      RINGS,
      (share, turn) => {
        const radius = bark(turn, end / 2).radius * (1 - share);
        const ring = 0.5 + 0.5 * Math.sin(share * 46 + around(turn, 0, 1.2, 1) * 5);
        const crack = smoothstepBetween(0.05, 0, Math.abs(Math.sin(turn * 1.5 + 0.4))) * share;
        tint.copy(HEARTWOOD[0]).lerp(HEARTWOOD[1], Math.min(1, ring * 0.55 + crack + (share < 0.08 ? 1 : 0)));
        return add((end / 2) * (1 + 0.012 * share), Math.sin(turn) * radius, Math.cos(turn) * radius);
      },
      end > 0 === false,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** How high its middle lies when it's `size` long, sunk a little into the ground. */
export const LOG_LIFT = RADIUS * 0.88;
