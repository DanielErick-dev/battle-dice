import { ShaderMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

const VERTEX = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vAt;
void main() {
  vNormalView = normalize(normalMatrix * normal);
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Dark seas, craters with lit rims and bright rays, under a red light that burns at the limb. */
const FRAGMENT = /* glsl */ `
uniform float uPower;
varying vec3 vNormalView;
varying vec3 vAt;
${GLSL_NOISE}
float rough(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.1 + 5.0) * 0.26 + noise(p * 4.4 + 9.0) * 0.14 + noise(p * 9.1 + 2.0) * 0.1;
}
/** One crater a cell at most: below 0 in its bowl, above on its rim. */
float craters(vec2 p) {
  vec2 cell = floor(p);
  float height = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 at = cell + vec2(float(x), float(y));
    float size = 0.12 + 0.3 * hash(at + 7.0);
    float away = length(p - at - vec2(hash(at), hash(at + 3.0))) / size;
    float there = step(0.45, hash(at + 13.0));
    height += there * (exp(-pow((away - 1.0) * 5.0, 2.0)) - 0.7 * smoothstep(1.0, 0.5, away));
  }
  return height;
}
void main() {
  // The face it shows, spread a little at the limb as a ball's would be.
  vec2 p = vAt.xy * (1.0 + 0.35 * dot(vAt.xy, vAt.xy));
  float seas = smoothstep(0.42, 0.6, rough(p * 1.5 + vec2(3.0, 1.0)));
  float ground = rough(p * 6.0 + 20.0);
  vec3 stone = mix(vec3(0.16, 0.006, 0.008), vec3(0.95, 0.1, 0.05), seas * 0.75 + ground * 0.35 - 0.1);
  float pits = craters(p * 3.2 + 4.0) + 0.6 * craters(p * 7.5 + 1.0) + 0.35 * craters(p * 15.0);
  stone *= max(0.25, 1.0 + 0.42 * pits);
  float facing = clamp(vNormalView.z, 0.0, 1.0);
  float rim = pow(1.0 - facing, 3.0);
  vec3 lit = stone * (0.5 + 0.6 * facing) + vec3(1.5, 0.12, 0.06) * rim;
  gl_FragColor = vec4(lit * uPower, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** The Crimson Moon's face, for a unit sphere; `uPower` is how bright it burns. */
export function moonStone(): ShaderMaterial {
  return new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uPower: { value: 1 } } });
}
