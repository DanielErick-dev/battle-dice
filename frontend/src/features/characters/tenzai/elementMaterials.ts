/** What the bent elements are made of: water you can see through, fire that eats itself up, air drawn in streaks. */
import { AdditiveBlending, DoubleSide, FrontSide, ShaderMaterial, type IUniform } from "three";
import type { Element } from "@/game/domain/types";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";

/** uv.x runs along a stream (0 the head), uv.y round it. `uSwell` ripples the surface, in the geometry's own units. */
const VERTEX = /* glsl */ `
  uniform float uTime, uSwell;
  varying vec2 vUv;
  varying vec3 vNormalV, vViewV;
  ${GLSL_STEADY_NOISE}
  void main() {
    vUv = uv;
    float ripple = steadyNoise(position.xy * 5.0 + vec2(uTime * 2.1, position.z * 5.0 - uTime * 1.7)) - 0.5;
    vec4 seen = modelViewMatrix * vec4(position + normal * ripple * uSwell, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vViewV = normalize(-seen.xyz);
    gl_Position = projectionMatrix * seen;
  }`;

const HEAD = /* glsl */ `
  uniform float uTime, uBright;
  varying vec2 vUv;
  varying vec3 vNormalV, vViewV;
  ${GLSL_STEADY_NOISE}
  const float TAU = 6.2831853;
  // Noise on the tube's skin, seamless round it, running from the head to the tail.
  float skin(float scale, float along, float speed) {
    vec2 ring = vec2(cos(vUv.y * TAU), sin(vUv.y * TAU)) * scale;
    return steadyNoise(ring + vec2(vUv.x * along - uTime * speed, vUv.x * along * 0.6 + 11.0));
  }`;

/** Kept under 1.0 but for the glints, so the bloom leaves the water clear. */
const WATER = /* glsl */ `${HEAD}
  void main() {
    float a = skin(1.6, 14.0, 5.0), b = skin(3.1, 30.0, 9.0);
    vec3 n = normalize(vNormalV + vec3(a - 0.5, b - 0.5, 0.0) * 0.9);
    vec3 v = normalize(vViewV);
    float facing = abs(dot(n, v));
    float rim = pow(1.0 - facing, 2.2);
    // Dark where you look through the thick of it, light where it bends away.
    vec3 color = mix(vec3(0.02, 0.17, 0.28), vec3(0.2, 0.55, 0.68), rim * 0.8 + a * 0.35);
    color += vec3(0.45, 0.75, 0.85) * rim * 0.45;
    float glint = pow(max(dot(reflect(-v, n), normalize(vec3(0.35, 0.8, 0.5))), 0.0), 36.0);
    float foam = smoothstep(0.62, 0.9, b * 0.7 + a * 0.45) * (0.35 + 0.65 * smoothstep(0.25, 0.0, vUv.x));
    color = mix(color, vec3(0.8, 0.92, 0.96), foam * 0.75) + vec3(1.0) * glint * 1.1;
    gl_FragColor = vec4(color, uBright * clamp(0.62 + rim * 0.35 + foam * 0.3 + glint, 0.0, 1.0));
  }`;

const FIRE = /* glsl */ `${HEAD}
  void main() {
    float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
    float lick = skin(1.7, 9.0, 6.5) * 0.65 + skin(3.6, 22.0, 11.0) * 0.35;
    // Eaten away from the rim in and from the tail up.
    float heat = facing * 1.25 - vUv.x * 0.75 + (lick - 0.62) * 1.5;
    float body = smoothstep(0.0, 0.35, heat);
    // Deep, and pale only at the very core: the match's film look (AgX) washes bright orange out to cream.
    vec3 color = mix(vec3(0.6, 0.03, 0.0), vec3(1.0, 0.28, 0.008), smoothstep(0.05, 0.4, heat));
    color = mix(color, vec3(1.0, 0.64, 0.12), smoothstep(0.5, 0.95, heat));
    gl_FragColor = vec4(color * (1.0 + smoothstep(0.7, 1.1, heat) * 0.5), body * uBright);
  }`;

const WIND = /* glsl */ `${HEAD}
  void main() {
    float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
    float drift = skin(1.3, 5.0, 2.0);
    float streak = pow(0.5 + 0.5 * sin(vUv.y * TAU * 3.0 + vUv.x * 16.0 - uTime * 11.0 + drift * 6.0), 7.0);
    float gauze = pow(1.0 - facing, 2.0) * 0.35 + drift * 0.14;
    float ends = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.55, vUv.x);
    gl_FragColor = vec4(mix(vec3(0.62, 0.95, 0.82), vec3(0.95, 1.0, 0.98), streak), (streak * 0.42 + gauze * 0.6) * ends * uBright);
  }`;

export interface ElementUniforms {
  uTime: IUniform<number>;
  uBright: IUniform<number>;
  uSwell: IUniform<number>;
}

export type ElementMaterial = ShaderMaterial & { uniforms: ShaderMaterial["uniforms"] & ElementUniforms };

export function elementMaterial(element: Exclude<Element, "earth">, swell = 0.05): ElementMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: { water: WATER, fire: FIRE, wind: WIND }[element],
    uniforms: { uTime: { value: 0 }, uBright: { value: 1 }, uSwell: { value: swell } },
    transparent: true,
    depthWrite: false,
    side: element === "wind" ? DoubleSide : FrontSide,
    toneMapped: element === "water",
    ...(element === "water" ? {} : { blending: AdditiveBlending }),
  }) as ElementMaterial;
}
