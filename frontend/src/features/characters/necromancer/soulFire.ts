import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";

/** Soul fire on an upright plane: a hooded wisp with hollow eyes and mouth, its tail licking up off the ground. */
export function soulFire(edge: Color): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uBright: { value: 0 },
      uSeed: { value: 0 },
      /** 1: crying out, the mouth wide open. */
      uCry: { value: 0 },
      uEdge: { value: edge },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBright, uSeed, uCry;
      uniform vec3 uEdge;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float up = vAt.y;
        float t = uTime * 1.5 + uSeed * 13.0;
        // It sways more the nearer the ground: the head leads, the tail follows.
        float sway = (steadyNoise(vec2(up * 3.0 + t, 7.0)) - 0.5) * 0.5 * (1.0 - up);
        float x = (vAt.x - 0.5 - sway) * 2.0;
        float wide = 0.62 * smoothstep(0.0, 0.62, up) * sqrt(max(0.0, 1.0 - pow(max(0.0, up - 0.55) / 0.42, 2.0)));
        float torn = steadyNoise(vec2(x * 3.5 + 4.0, up * 6.0 - t * 1.7));
        float body = smoothstep(0.0, 0.5, wide * (0.7 + 0.6 * torn) - abs(x));
        float rim = body * (1.0 - body) * 4.0;
        vec2 eye = vec2(abs(x) - 0.17, (up - 0.74) * 2.4 + abs(x) * 0.25);
        float hollow = smoothstep(0.05, 0.1, length(eye * vec2(1.0, 0.7)));
        float gape = mix(0.045, 0.1, uCry);
        float mouth = smoothstep(gape, gape + 0.05, length(vec2(x * 1.2, (up - 0.6 + uCry * 0.03) * mix(1.5, 0.95, uCry))));
        float lit = (body * (0.3 + 0.5 * torn) + rim * 0.6) * mix(0.1, 1.0, hollow * mouth);
        vec3 heart = vec3(0.75, 1.0, 0.92);
        gl_FragColor = vec4(mix(uEdge, heart, clamp(rim * 0.55 + torn * 0.2, 0.0, 1.0)) * lit * 1.5, uBright);
      }`,
  });
}
