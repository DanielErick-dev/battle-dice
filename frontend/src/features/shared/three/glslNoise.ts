/** `<prefix>Hash(vec2)`: a hash from 0 to 1; each caller keeps its own `seed`, which sets its pattern. */
export function glslHash(prefix: string, seed: readonly [number, number]): string {
  return hashCode(`${prefix}Hash`, seed);
}

/** `<prefix>Hash` plus `<prefix>Noise(vec2)`: smooth value noise from 0 to 1 over the hash's lattice. */
export function glslValueNoise(prefix: string, seed: readonly [number, number]): string {
  return noiseCode(`${prefix}Hash`, `${prefix}Noise`, seed);
}

/** Plain `hash(vec2)` and `noise(vec2)` for shaders that own their whole program (effects, auras, flames). */
export const GLSL_NOISE = noiseCode("hash", "noise", [127.1, 311.7]);

function hashCode(name: string, [a, b]: readonly [number, number]): string {
  return `float ${name}(vec2 p) { return fract(sin(dot(p, vec2(${glslFloat(a)}, ${glslFloat(b)}))) * 43758.5453); }`;
}

function noiseCode(hash: string, noise: string, seed: readonly [number, number]): string {
  return `${hashCode(hash, seed)}
float ${noise}(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(${hash}(i), ${hash}(i + vec2(1.0, 0.0)), f.x),
             mix(${hash}(i + vec2(0.0, 1.0)), ${hash}(i + vec2(1.0, 1.0)), f.x), f.y);
}`;
}

function glslFloat(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}
