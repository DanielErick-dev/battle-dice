import { DoubleSide, ShaderMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

const VERTEX = /* glsl */ `
  uniform float uBurst;
  attribute vec3 aShard;
  attribute vec3 aSpin;
  varying vec3 vView;
  varying vec3 vHeart;
  vec3 turned(vec3 p, vec3 axis, float angle) {
    return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - cos(angle));
  }
  void main() {
    vHeart = position;
    float thrown = 1.0 - pow(1.0 - uBurst, 3.0);
    vec3 local = turned(position - aShard, normalize(aSpin), uBurst * 3.0) * (1.0 - uBurst * uBurst);
    vec3 p = aShard + local + normalize(aShard) * thrown * 0.75;
    p.y -= uBurst * uBurst * 0.5;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vView = view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

// Near black blood crystal: flat cut faces, a crimson edge, an ember beating inside, and light through its cracks.
const FRAGMENT = /* glsl */ `
  uniform float uBeat;
  uniform float uCracks;
  uniform float uBurst;
  varying vec3 vView;
  varying vec3 vHeart;
  ${GLSL_NOISE}
  vec2 cell(vec2 i) { return vec2(hash(i), hash(i + 17.3)); }
  // Distance to the nearest border between voronoi cells.
  float border(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 nearest = vec2(0.0);
    float best = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 to = vec2(float(x), float(y)) + cell(i + vec2(float(x), float(y))) - f;
      if (dot(to, to) < best) { best = dot(to, to); nearest = to; }
    }
    float edge = 8.0;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec2 to = vec2(float(x), float(y)) + cell(i + vec2(float(x), float(y))) - f;
      vec2 apart = to - nearest;
      if (dot(apart, apart) > 1e-4) edge = min(edge, dot(0.5 * (nearest + to), normalize(apart)));
    }
    return edge;
  }
  void main() {
    vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
    vec3 eye = normalize(-vView);
    float facing = clamp(dot(normal, eye), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.5);
    float key = pow(max(dot(normal, normalize(eye + normalize(vec3(0.5, 0.8, 0.6)))), 0.0), 60.0);
    float fill = max(dot(normal, normalize(vec3(-0.6, 0.35, 0.5))), 0.0);
    float cut = hash(floor(normal.xy * 9.0));

    vec3 color = mix(vec3(0.008, 0.001, 0.003), vec3(0.09, 0.002, 0.012), fill * 0.8 + cut * 0.25);
    float reach = length(vHeart.xy);
    color += vec3(0.5, 0.008, 0.035) * smoothstep(0.42, 0.0, reach) * (0.06 + uBeat * 0.6);
    color += vec3(0.7, 0.02, 0.07) * rim * 0.6;
    color += vec3(1.0, 0.62, 0.6) * key * 0.9;

    // The cracks run out from its middle.
    vec2 at = vHeart.xy * 4.2 + noise(vHeart.xy * 9.0) * 0.35 + step(0.0, vHeart.z) * 7.0;
    float crack = border(at);
    float open = smoothstep(uCracks * 0.85 + 0.02, uCracks * 0.85 - 0.18, reach) * step(0.001, uCracks);
    float width = 0.045 * uCracks;
    color *= 1.0 - open * smoothstep(width * 3.5, width, crack) * 0.85;
    float lit = open * smoothstep(width, width * 0.25, crack);
    color += (vec3(1.5, 0.16, 0.12) + vec3(0.9, 0.55, 0.2) * uBeat) * lit;

    // The shards burn away from their edges.
    float ash = noise(vHeart.xy * 14.0 + vHeart.z * 9.0);
    float left = ash - smoothstep(0.45, 1.0, uBurst) * 1.1;
    if (left < 0.0) discard;
    color += vec3(1.6, 0.28, 0.08) * smoothstep(0.12, 0.0, left) * step(0.45, uBurst);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Her heart of blood crystal, for solidHeart: `uBeat` lights its ember, `uCracks` opens it, `uBurst` breaks it apart. */
export function cursedHeartMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uBeat: { value: 0 }, uCracks: { value: 0 }, uBurst: { value: 0 } },
    side: DoubleSide,
  });
}
