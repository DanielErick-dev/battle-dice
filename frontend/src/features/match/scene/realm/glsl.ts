import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

/** Shared GLSL value noise + fbm (no reserved words: `half`, `input`, `sample`… break some drivers). */
export const NOISE_GLSL = /* glsl */ `
${GLSL_NOISE}
  float fbm(vec2 p) {
    float total = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      total += noise(p) * amplitude;
      p *= 2.05;
      amplitude *= 0.5;
    }
    return total;
  }
`;

/** Plain vertex shader handing the fragment its UVs. */
export const UV_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
