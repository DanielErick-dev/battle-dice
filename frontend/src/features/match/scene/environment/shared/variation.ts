import type { Color } from "three";

function hash(x: number, z: number, salt: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** A copy's own shade, from where it stands: a little lighter or darker, warmer or greener (multiplied over its colours). */
export function copyTint(x: number, z: number, out: Color): Color {
  const light = 0.84 + hash(x, z, 1) * 0.3;
  const warm = (hash(x, z, 2) - 0.5) * 0.14;
  return out.setRGB(light * (1 + warm), light * (1 + Math.abs(warm) * 0.3), light * (1 - warm));
}

/** A copy's own build, from where it stands: a little wider or narrower than tall (x, z stretch; 1 is as modelled). */
export function copyStretch(x: number, z: number): [number, number] {
  return [0.88 + hash(x, z, 3) * 0.24, 0.88 + hash(x, z, 4) * 0.24];
}
