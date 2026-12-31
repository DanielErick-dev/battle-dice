"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { PlaneGeometry, ShaderMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposal } from "../kit/dispose";
import type { Struck } from "../kit/struck";
import { lidAt, whirlAt } from "./genjutsu";
import { EYE } from "./layout";

/** The eye that opens in the sky behind her: a burning iris, three curled marks chasing one another round it. */
export function SkyEye({ struck }: { struck: Struck }) {
  const parts = useMemo(() => ({ card: new PlaneGeometry(2, 2), eye: eyeMaterial() }), []);
  useDisposal(parts);
  useFrame(({ clock }) => {
    const since = struck();
    uniform(parts.eye, "uTime").value = clock.elapsedTime;
    uniform(parts.eye, "uLid").value = lidAt(since, clock.elapsedTime);
    uniform(parts.eye, "uWhirl").value = whirlAt(since);
  });
  // The card is wider than the eye, for its glow.
  return (
    <mesh
      geometry={parts.card}
      material={parts.eye}
      position={[0, EYE.y, EYE.z]}
      scale={EYE.radius * 1.7}
      renderOrder={-2}
    />
  );
}

function eyeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uLid: { value: 0 }, uWhirl: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = (uv * 2.0 - 1.0) * 1.7; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLid, uWhirl;
      varying vec2 vAt;
      ${GLSL_NOISE}
      vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
      /** One curled mark: a round head on the ring, its tail thinning back along it. */
      float mark(vec2 p) {
        float head = 0.125 - length(p - vec2(0.0, 0.53));
        float turn = atan(p.x, p.y);
        float back = clamp(turn / 1.25, 0.0, 1.0);
        float path = 0.53 + 0.11 * sin(back * 2.2);
        float tail = 0.115 * pow(1.0 - back, 0.85) - abs(length(p) - path);
        return max(head, turn > 0.0 && turn < 1.25 ? tail : -1.0);
      }
      void main() {
        float reach = length(vAt);
        float turn = atan(vAt.y, vAt.x);
        // Lids: two arcs that meet at its corners.
        float lids = uLid * 1.06 * sqrt(max(0.0, 1.0 - pow(abs(vAt.x) / 1.04, 2.4))) - abs(vAt.y);
        float soft = fwidth(vAt.y) * 1.5;
        float open = smoothstep(-soft, soft, lids) * step(0.001, uLid);
        float inside = smoothstep(1.0, 1.0 - soft * 1.5, reach);
        // Fibres drawn in towards the pupil, slow fire moving down them.
        float fibre = noise(vec2(cos(turn), sin(turn)) * (13.0 + reach * 3.0)) * 0.6 + noise(vec2(cos(turn), sin(turn)) * 31.0 + reach * 4.0) * 0.4;
        float crawl = noise(vec2(cos(turn), sin(turn)) * 5.0 + vec2(uTime * 0.12, reach * 6.0 + uTime * 0.7));
        vec3 iris = mix(vec3(0.17, 0.0, 0.004), vec3(0.86, 0.03, 0.022), clamp(0.15 + 0.55 * fibre * fibre + 0.5 * crawl * smoothstep(0.1, 0.8, reach), 0.0, 1.0));
        iris *= 0.3 + 0.72 * smoothstep(0.95, 0.35, abs(reach - 0.5));
        // The thin ring the marks run on.
        iris *= 1.0 - 0.75 * smoothstep(0.022, 0.008, abs(reach - 0.53));
        float black = smoothstep(0.2, 0.19, reach);
        for (int each = 0; each < 3; each++) black = max(black, smoothstep(-0.006, 0.008, mark(turned(vAt, uWhirl + float(each) * 2.09440))));
        black = max(black, smoothstep(0.9, 0.975, reach));
        iris = mix(iris, vec3(0.008, 0.0, 0.004), black);
        // A wet light over it, and shade under the lid.
        iris += vec3(0.34, 0.1, 0.08) * exp(-pow(length((vAt - vec2(-0.34, 0.5)) / vec2(0.26, 0.07)), 2.0));
        iris *= 0.35 + 0.65 * smoothstep(0.0, 0.3, lids);
        // Light leaks round its rim and along the lids.
        float leak = exp(-abs(lids) * 13.0) * smoothstep(1.12, 0.7, abs(vAt.x)) * smoothstep(0.0, 0.1, uLid) * (1.0 - 0.9 * smoothstep(0.6, 1.0, uLid));
        float halo = exp(-max(0.0, reach - 0.95) * 4.2) * uLid * 0.42 * smoothstep(1.7, 1.2, reach);
        float body = open * inside;
        vec3 color = mix(vec3(1.0, 0.06, 0.03), iris, body) + vec3(1.0, 0.3, 0.16) * leak * 0.7;
        gl_FragColor = vec4(color, max(body, min(1.0, max(halo, leak))));
        #include <colorspace_fragment>
      }`,
  });
}
