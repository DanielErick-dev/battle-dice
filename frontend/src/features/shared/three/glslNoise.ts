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

/** `steadyNoise(vec2)`: the same noise under its own name, for shaders laid over a material that has a `noise` already. */
export const GLSL_STEADY_NOISE = noiseCode("steadyHash", "steadyNoise", [0, 0]);

/** Without a sine: its rounding tears wide, slow patterns (mist, clouds) into blocks on some GPUs. */
function hashCode(name: string, [a, b]: readonly [number, number]): string {
  return `float ${name}(vec2 p) {
  vec3 q = fract(vec3(p.xyx + vec3(${glslFloat(a)}, ${glslFloat(b)}, ${glslFloat(a)})) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}`;
}

function noiseCode(hash: string, noise: string, seed: readonly [number, number]): string {
  return `${hashCode(hash, seed)}
${latticeCode(hash, noise)}`;
}

/** The corners go through floor(): folded into the hash's constants they'd round unlike their neighbours', and tear. */
function latticeCode(hash: string, noise: string): string {
  return `float ${noise}(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 j = floor(i + 1.5);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(${hash}(i), ${hash}(vec2(j.x, i.y)), f.x),
             mix(${hash}(vec2(i.x, j.y)), ${hash}(j), f.x), f.y);
}`;
}

function glslFloat(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}
