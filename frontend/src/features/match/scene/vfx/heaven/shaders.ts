import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

const TUBE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vToEye;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalMatrix * normal;
    vToEye = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

export const AEGIS_VERTEX = TUBE_VERTEX;

/** A veil of light: brightest at the floor and at its edges, thin rays climbing it, arches traced low round it. */
export const AEGIS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vToEye;
${GLSL_NOISE}
  void main() {
    float facing = abs(dot(normalize(vNormalView), normalize(vToEye)));
    float edge = pow(clamp(1.0 - facing, 0.0, 1.0), 2.0);
    float up = clamp(vUv.y, 0.0, 1.0);
    float fade = pow(1.0 - up, 1.8) * smoothstep(0.0, 0.04, up);
    // Mirrored, so the noise meets itself where the tube closes.
    float around = abs(vUv.x * 2.0 - 1.0);
    float rays = noise(vec2(around * 23.0 + sin(uTime * 0.3), uTime * 0.35));
    rays = smoothstep(0.45, 0.95, rays);
    float across = abs(fract(vUv.x * 12.0) - 0.5) * 2.0;
    float arch = 0.36 - 0.17 * across * across;
    float line = 1.0 - smoothstep(0.004, 0.018, abs(up - arch));
    float light = fade * (0.10 + 0.34 * rays + 0.30 * edge) + line * 0.30;
    gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * light * uPower, 1.0);
  }
`;

export const PILLAR_VERTEX = TUBE_VERTEX;

/** Light poured down from the sky: a white core, gold shafts drifting in it, its head coming down first. */
export const PILLAR_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uDown;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vToEye;
${GLSL_NOISE}
  void main() {
    float facing = abs(dot(normalize(vNormalView), normalize(vToEye)));
    float core = pow(clamp(facing, 0.0, 1.0), 2.4);
    float up = clamp(vUv.y, 0.0, 1.0);
    float reached = smoothstep(0.0, 0.12, up - (1.0 - uDown));
    float fade = smoothstep(1.0, 0.55, up);
    float around = abs(vUv.x * 2.0 - 1.0);
    float shafts = noise(vec2(around * 15.0 + uTime * 0.5, up * 1.5 + uTime * 0.8)) * 0.6
                 + noise(vec2(around * 37.0 - uTime * 0.7, up * 2.5)) * 0.4;
    vec3 gold = vec3(1.0, 0.76, 0.36);
    vec3 white = vec3(1.0, 0.95, 0.82);
    float light = core * fade * reached * (0.10 + 0.42 * shafts);
    gl_FragColor = vec4(mix(gold, white, core * 0.7) * light * uPower, 1.0);
  }
`;

export const SEAL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The sun drawn in light on the floor: rings and rays, written outwards as it opens. */
export const SEAL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uOpen;
  varying vec2 vUv;
  float ring(float d, float at, float width) { return 1.0 - smoothstep(width * 0.4, width, abs(d - at)); }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    // atan is undefined at the very middle.
    float a = d > 0.001 ? atan(p.y, p.x) : 0.0;
    float turn = a + uTime * 0.25;
    float spoke = abs(fract(turn / 6.28318 * 12.0) - 0.5) * 2.0;
    float rays = smoothstep(0.55, 0.98, spoke - (d - 0.34) * 0.9) * step(0.34, d) * step(d, 0.72);
    float ticks = step(0.7, abs(fract((a - uTime * 0.15) / 6.28318 * 48.0) - 0.5) * 2.0) * step(0.80, d) * step(d, 0.86);
    float lines = ring(d, 0.32, 0.016) + ring(d, 0.76, 0.014) + ring(d, 0.90, 0.022);
    float glow = exp(-d * 3.2) * 0.8;
    float drawn = 1.0 - smoothstep(uOpen - 0.08, uOpen, d);
    float light = (lines + rays * 0.65 + ticks * 0.6 + glow) * drawn * (1.0 - smoothstep(0.92, 1.0, d));
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.46) * light * uPower, 1.0);
  }
`;
