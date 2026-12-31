"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Mesh } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { easeOutBack, ramp } from "../shared/easing";
import { GLSL_TOMOE } from "./tomoe";

/** Her three marks turning over the head of whoever she has in a trance. */
export function TranceEye() {
  const mesh = useRef<Mesh>(null);
  const material = useDisposable(useMemo(() => tranceMaterial(), []));
  const age = useAge();
  useFrame(({ clock, camera }) => {
    if (!mesh.current) return;
    const t = age(clock.elapsedTime);
    mesh.current.quaternion.copy(camera.quaternion);
    mesh.current.scale.setScalar(0.42 * Math.max(0.001, easeOutBack(ramp(t, 0, 0.35))));
    uniform(material, "uWhirl").value = t * 3.4;
  });
  return (
    <mesh ref={mesh} material={material} position-y={2.45} renderOrder={4}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

function tranceMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uWhirl: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = (uv * 2.0 - 1.0) * 1.35; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uWhirl;
      varying vec2 vAt;
      ${GLSL_TOMOE}
      void main() {
        float reach = length(vAt);
        float soft = fwidth(reach) * 1.5;
        float iris = smoothstep(0.9, 0.9 - soft, reach);
        float black = max(smoothstep(-soft, soft, marks(vAt, uWhirl)), smoothstep(0.2, 0.2 - soft, reach));
        black = max(black, smoothstep(0.8, 0.86, reach));
        black = max(black, smoothstep(0.03, 0.01, abs(reach - 0.53)) * 0.7);
        vec3 red = mix(vec3(1.0, 0.09, 0.05), vec3(0.45, 0.0, 0.01), smoothstep(0.2, 0.9, reach));
        float glow = exp(-max(0.0, reach - 0.88) * 7.0) * 0.6 * smoothstep(1.35, 1.1, reach);
        gl_FragColor = vec4(mix(vec3(1.0, 0.05, 0.03), mix(red, vec3(0.01, 0.0, 0.003), black), iris), max(iris, glow));
        #include <colorspace_fragment>
      }`,
  });
}
