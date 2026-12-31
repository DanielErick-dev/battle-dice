import { DoubleSide, ShaderMaterial } from "three";
import { wornSkin } from "./wornSkin";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";

/**
 * Clear ice lit from within: deep where you look into it, bright at its edges, a glint running over its facets.
 * `uFrozen` is how far out from its own middle it has formed (in its units), its growing edge white-hot. Under 1, `heart` leaves its middle that much darker.
 * `snowed` is how much snow has settled on whatever faces up (0 to 1).
 */
export function iceMaterial(deep: string, bright: string, heart = 1, snowed = 0): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFrozen: { value: 99 },
      uFlash: { value: 0 },
      uHeart: { value: heart },
      uSnowed: { value: snowed },
      uSkin: { value: wornSkin() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalSeen, vSeen, vOwn, vPlace;
      varying float vUp;
      void main() {
        vec4 at = vec4(position, 1.0);
        vec3 facing = normal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
          facing = mat3(instanceMatrix) * facing;
        #endif
        vec4 seen = modelViewMatrix * at;
        vOwn = position;
        vPlace = (modelMatrix * at).xyz;
        vUp = normalize(mat3(modelMatrix) * facing).y;
        vSeen = -seen.xyz;
        vNormalSeen = normalMatrix * facing;
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uFrozen, uFlash, uHeart, uSnowed;
      uniform sampler2D uSkin;
      varying vec3 vNormalSeen, vSeen, vOwn, vPlace;
      varying float vUp;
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
        // Flaws hanging at three depths inside it: they slide against each other as it turns.
        float flaws = 0.0;
        for (int layer = 1; layer < 4; layer++) {
          vec2 inside = vPlace.xy * 1.3 + vPlace.z * 0.9 + eye.xy * 0.13 * float(layer) + float(layer) * 0.37;
          vec4 flaw = texture2D(uSkin, inside);
          flaws += (flaw.g * 0.9 + smoothstep(0.72, 0.95, flaw.r) * 0.35) / float(layer);
        }
        colour += vec3(${bright}) * flaws * 0.32;
        // The sky and the snow about it, mirrored in each facet.
        vec3 mirrored = reflect(-eye, facing);
        float pane = smoothstep(0.42, 0.72, steadyNoise(mirrored.xy * 1.9 + mirrored.z * 1.3 + 5.0));
        colour = mix(colour, vec3(0.75, 0.92, 1.0), pane * (0.1 + 0.55 * rim));
        float settled = texture2D(uSkin, vPlace.xz * 0.9 + vPlace.y * 0.4).r;
        float snow = uSnowed * smoothstep(0.24, 0.42, vUp * (gl_FrontFacing ? 1.0 : -1.0) + (settled - 0.5) * 0.4);
        colour = mix(colour, vec3(0.72, 0.84, 0.95) * (0.55 + 0.45 * lit + 0.15 * settled), snow);
        gl_FragColor = vec4(colour, mix(0.9, 1.0, snow));
        #include <colorspace_fragment>
      }
    `,
    side: DoubleSide,
    transparent: true,
  });
}
