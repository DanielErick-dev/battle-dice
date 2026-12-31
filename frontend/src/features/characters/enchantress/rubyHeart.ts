import { ShaderMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

const VERTEX = /* glsl */ `
  uniform float uBurst;
  varying vec3 vView;
  varying vec3 vNormal;
  varying vec3 vHeart;
  void main() {
    vHeart = position;
    vec4 view = modelViewMatrix * vec4(position + normal * uBurst * 0.12, 1.0);
    vView = view.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * view;
  }
`;

// A polished ruby: soft windows of light on its skin, a red rim, and deep inside cut faces, gold dust and the glow of its beat.
const FRAGMENT = /* glsl */ `
  uniform float uBeat;
  uniform float uBurst;
  uniform float uTime;
  varying vec3 vView;
  varying vec3 vNormal;
  varying vec3 vHeart;
  ${GLSL_NOISE}
  float cloud(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 5.0) * 0.4; }
  // A soft-edged window of light, seen in the reflection.
  float pane(vec3 r, vec3 toward, vec2 half_) {
    vec3 across = normalize(cross(toward, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(across, toward);
    vec2 at = abs(vec2(dot(r, across), dot(r, up))) - half_;
    return smoothstep(0.1, -0.05, length(max(at, 0.0))) * smoothstep(0.0, 0.3, dot(r, toward));
  }
  // The flat face at p in a field of irregular ones: which way it leans, and two numbers of its own.
  vec2 facet(vec2 p, out vec2 own) {
    vec2 i = floor(p);
    float best = 8.0;
    vec2 cell = i;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 at = i + vec2(float(x), float(y));
      vec2 to = at + vec2(hash(at), hash(at + 17.3)) - p;
      if (dot(to, to) < best) { best = dot(to, to); cell = at; }
    }
    own = vec2(hash(cell + 31.7), hash(cell + 5.1));
    return vec2(hash(cell + 2.9), hash(cell + 11.3)) - 0.5;
  }
  void main() {
    vec3 normal = normalize(vNormal);
    vec3 eye = normalize(-vView);
    float facing = clamp(dot(normal, eye), 0.0, 1.0);
    vec3 mirrored = reflect(-eye, normal);
    float fresnel = 0.05 + 0.95 * pow(1.0 - facing, 4.0);

    // Looked into: the cut faces at its back slide under the skin as it turns, each catching the light on its own.
    vec2 deep = vHeart.xy - normal.xy * 0.2 + eye.xy * 0.05;
    vec3 inside = vec3(0.0);
    for (int layer = 0; layer < 2; layer++) {
      float far = float(layer);
      vec2 tint;
      vec2 leaning = facet(deep * (6.5 + far * 4.5) + far * 9.0 - mirrored.xy * (0.25 + far * 0.2), tint);
      vec3 bounced = normalize(vec3(leaning * 1.5 + normal.xy * 0.7, 0.75));
      float caught = pow(max(dot(bounced, normalize(vec3(-0.45, 0.6, 0.65))), 0.0), 7.0);
      caught += 0.55 * pow(max(dot(bounced, normalize(vec3(0.6, -0.35, 0.7))), 0.0), 9.0);
      inside += mix(vec3(0.55, 0.0, 0.02), vec3(1.0, 0.09, 0.1), tint.x) * (caught * 0.5 + tint.y * tint.y * 0.05) * (1.0 - far * 0.4);
    }
    float core = smoothstep(0.5, 0.0, length(deep - vec2(0.0, 0.04)));
    vec3 color = vec3(0.02, 0.0, 0.003) + inside * (0.35 + 0.65 * facing);
    color += vec3(0.75, 0.012, 0.04) * core * (0.05 + 0.3 * uBeat);
    vec2 speck = deep * 30.0 + vec2(uTime * 0.25, -uTime * 0.4);
    float dust = step(0.95, hash(floor(speck))) * smoothstep(0.3, 0.05, length(fract(speck) - 0.5));
    color += vec3(1.4, 0.75, 0.32) * dust * facing * (0.5 + 0.5 * sin(uTime * 3.0 + hash(floor(speck) + 3.0) * 6.283));

    color += vec3(1.0, 0.93, 0.9) * pane(mirrored, normalize(vec3(-0.5, 0.62, 0.6)), vec2(0.13, 0.2)) * 0.8;
    color += vec3(1.0, 0.55, 0.5) * pane(mirrored, normalize(vec3(0.75, -0.25, 0.5)), vec2(0.03, 0.3)) * 0.3;
    color += vec3(0.95, 0.06, 0.13) * fresnel * 0.5;

    // Set in a beaded band of gold round its edge.
    float band = smoothstep(0.1, 0.085, abs(vHeart.z));
    float bead = 0.65 + 0.35 * abs(sin(atan(vHeart.y, vHeart.x) * 46.0));
    vec3 gold = vec3(0.1, 0.045, 0.01) + vec3(0.85, 0.5, 0.16) * (pow(facing, 1.5) * 0.35 + pow(max(mirrored.y, 0.0), 2.0) * 0.8);
    gold += vec3(1.5, 1.1, 0.6) * pow(max(dot(mirrored, normalize(vec3(-0.5, 0.62, 0.6))), 0.0), 14.0);
    color = mix(color, gold * bead, band);

    // It comes undone from its edges, each hole rimmed with gold.
    float left = cloud(vHeart.xy * 7.0 + vHeart.z * 5.0) + 0.35 * (0.5 - length(vHeart.xy)) - uBurst * 1.5 + 0.02;
    if (uBurst > 0.0 && left < 0.0) discard;
    color += vec3(1.7, 0.6, 0.2) * smoothstep(0.045, 0.0, left) * step(0.001, uBurst);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Her jewel of a heart, polished ruby in a gold band, for solidHeart: `uBeat` lights it from inside, `uBurst` undoes it, `uTime` stirs it. */
export function rubyHeartMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uBeat: { value: 0 }, uBurst: { value: 0 }, uTime: { value: 0 } },
  });
}
