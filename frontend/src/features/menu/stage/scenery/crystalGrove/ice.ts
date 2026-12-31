import { DoubleSide, ShaderMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";

/**
 * Clear ice lit from within: deep where you look into it, bright at its edges, a glint running over its facets.
 * `uFrozen` is how far out from its own middle it has formed (in its units), its growing edge white-hot. Under 1, `heart` leaves its middle that much darker.
 */
export function iceMaterial(deep: string, bright: string, heart = 1): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFrozen: { value: 99 }, uFlash: { value: 0 }, uHeart: { value: heart } },
    vertexShader: /* glsl */ `
      varying vec3 vNormalSeen, vSeen, vOwn;
      void main() {
        vec4 at = vec4(position, 1.0);
        vec3 facing = normal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
          facing = mat3(instanceMatrix) * facing;
        #endif
        vec4 seen = modelViewMatrix * at;
        vOwn = position;
        vSeen = -seen.xyz;
        vNormalSeen = normalMatrix * facing;
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uFrozen, uFlash, uHeart;
      varying vec3 vNormalSeen, vSeen, vOwn;
      ${GLSL_STEADY_NOISE}
      void main() {
        float reach = length(vOwn.xy);
        float edge = uFrozen - reach + 0.05 * steadyNoise(vOwn.xy * 30.0);
        if (edge < 0.0) discard;
        vec3 facing = normalize(vNormalSeen) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 eye = normalize(vSeen);
        float rim = pow(1.0 - abs(dot(facing, eye)), 2.0);
        float lit = 0.5 + 0.5 * dot(facing, normalize(vec3(-0.4, 0.8, 0.5)));
        float glint = pow(max(0.0, dot(reflect(-eye, facing), normalize(vec3(0.35 * sin(uTime * 0.6), 0.7, 0.7)))), 26.0);
        float veins = steadyNoise(vOwn.xy * 14.0 + vOwn.z * 9.0);
        vec3 colour = mix(vec3(${deep}), vec3(${bright}), clamp((0.1 + lit * lit * 0.5 + veins * 0.2 + rim * 0.45) * mix(uHeart, 1.0, smoothstep(0.1, 0.95, reach)), 0.0, 1.0));
        colour += vec3(0.8, 0.95, 1.0) * (glint * 0.5 + exp(-edge * 22.0) * step(uFrozen, 50.0) * 0.9 + uFlash * 0.45);
        gl_FragColor = vec4(colour, 0.9);
        #include <colorspace_fragment>
      }
    `,
    side: DoubleSide,
    transparent: true,
  });
}
