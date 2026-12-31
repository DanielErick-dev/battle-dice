import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { smoothstep } from "@/features/characters/shared/easing";

const SIZE = 512;
/** Grains across one tile of the skin. */
export const SKIN_GRAINS = 16;

let skin: DataTexture | null = null;

/** The one skin every worn material shares: height, scratches, and the slope of both along each side. */
export function wornSkin(): DataTexture {
  if (skin) return skin;
  skin = new DataTexture(paintSkin(SIZE), SIZE, SIZE);
  skin.wrapS = skin.wrapT = RepeatWrapping;
  skin.magFilter = LinearFilter;
  // Smaller copies for further off, or the pits would sparkle.
  skin.minFilter = LinearMipmapLinearFilter;
  skin.generateMipmaps = true;
  skin.anisotropy = 4;
  skin.needsUpdate = true;
  return skin;
}

/** RGBA bytes of a skin `size` across that repeats without a seam. */
export function paintSkin(size: number): Uint8Array<ArrayBuffer> {
  const high = new Float32Array(size * size);
  for (const [cells, share] of [
    [SKIN_GRAINS, 0.5],
    [SKIN_GRAINS * 2, 0.28],
    [SKIN_GRAINS * 4, 0.15],
    [SKIN_GRAINS * 8, 0.07],
  ] as const)
    addNoise(high, size, cells, share);
  stretch(high);
  const marks = scratches(size);
  const bytes = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => {
    const index = ((y + size) % size) * size + ((x + size) % size);
    return high[index]! - marks[index]! * 0.25;
  };
  const steep = (size / SKIN_GRAINS) * 0.16;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const slope = [at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1)] as const;
      bytes.set(
        [high[index]!, marks[index]!, 0.5 + slope[0] * steep, 0.5 + slope[1] * steep].map((value) =>
          Math.round(Math.min(1, Math.max(0, value)) * 255),
        ),
        index * 4,
      );
    }
  return bytes;
}

function addNoise(into: Float32Array, size: number, cells: number, share: number) {
  const random = seededRandom(cells * 7 + 1);
  const lattice = Array.from({ length: cells * cells }, () => random());
  const knot = (x: number, y: number) => lattice[(y % cells) * cells + (x % cells)]!;
  for (let y = 0; y < size; y++) {
    const [row, down] = split((y / size) * cells);
    for (let x = 0; x < size; x++) {
      const [column, across] = split((x / size) * cells);
      const top = knot(column, row) * (1 - across) + knot(column + 1, row) * across;
      const foot = knot(column, row + 1) * (1 - across) + knot(column + 1, row + 1) * across;
      into[y * size + x]! += share * (top * (1 - down) + foot * down);
    }
  }
}

const split = (value: number): [number, number] => [Math.floor(value), smoothstep(value % 1)];

/** Spread over the whole of 0 to 1: summed noise crowds about its middle. */
function stretch(values: Float32Array) {
  let [least, most] = [Infinity, -Infinity];
  for (const value of values) [least, most] = [Math.min(least, value), Math.max(most, value)];
  for (let index = 0; index < values.length; index++) values[index] = (values[index]! - least) / (most - least);
}

/** Fine straight marks every which way, running over the seam. */
function scratches(size: number): Float32Array {
  const marks = new Float32Array(size * size);
  const random = seededRandom(77);
  for (let mark = 0; mark < 260; mark++) {
    const [fromX, fromY, turn] = [random() * size, random() * size, random() * Math.PI];
    const [long, deep] = [size * (0.03 + random() ** 2 * 0.22), 0.25 + random() * 0.75];
    for (let step = 0; step < long; step++) {
      const x = Math.floor(fromX + Math.cos(turn) * step + size * 2) % size;
      const y = Math.floor(fromY + Math.sin(turn) * step + size * 2) % size;
      marks[y * size + x] = Math.max(marks[y * size + x]!, deep * Math.sin((step / long) * Math.PI));
    }
  }
  return marks;
}
