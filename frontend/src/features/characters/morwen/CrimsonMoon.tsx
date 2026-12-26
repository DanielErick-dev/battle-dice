"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Group, type MeshBasicMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { AdditiveMaterial } from "../shared/additive";
import { useDisposable } from "../shared/disposal";
import { easeOutCubic, ramp } from "../shared/easing";
import { useSoftDisc } from "../shared/softDisc";
import { BEAST_MS } from "./beastTiming";

const RISE = BEAST_MS.moon / 1000;
/** In effect units (a figure stands 1.9): huge as it rises behind her, then a small one watching over her head. */
const RISING = { size: 1.5, y: 2.1, behind: -1.5 };
const RESTING = { size: 0.3, y: 2.75, behind: 0 };

const VERTEX = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vAt;
void main() {
  vNormalView = normalize(normalMatrix * normal);
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Dark seas and pale craters under a red light, burning brighter at the rim. */
const FRAGMENT = /* glsl */ `
uniform float uPower;
varying vec3 vNormalView;
varying vec3 vAt;
${GLSL_NOISE}
void main() {
  vec2 p = vAt.xy * 2.1 + vAt.z * 1.3;
  float seas = noise(p * 1.4 + 3.0) * 0.6 + noise(p * 3.1) * 0.3 + noise(p * 7.0) * 0.1;
  float craters = smoothstep(0.62, 0.8, noise(p * 5.3 + 11.0));
  float facing = clamp(vNormalView.z, 0.0, 1.0);
  vec3 stone = mix(vec3(0.32, 0.01, 0.01), vec3(1.25, 0.16, 0.08), smoothstep(0.3, 0.72, seas));
  stone += craters * vec3(0.35, 0.1, 0.06);
  float rim = pow(1.0 - facing, 2.2);
  gl_FragColor = vec4((stone * (0.55 + 0.45 * facing) + vec3(1.9, 0.2, 0.1) * rim) * uPower, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Her Crimson Moon: rises behind her as the card is played, then a small one keeps watch while nothing can touch her. */
export function CrimsonMoon() {
  const root = useRef<Group>(null);
  const halo = useRef<MeshBasicMaterial>(null);
  const pool = useRef<MeshBasicMaterial>(null);
  const age = useAge();
  const disc = useSoftDisc();
  const stone = useDisposable(
    useMemo(
      () => new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uPower: { value: 1 } } }),
      [],
    ),
  );
  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node) return;
    const t = age(clock.elapsedTime);
    const up = easeOutCubic(ramp(t, 0, RISE * 0.55));
    const settle = easeOutCubic(ramp(t, RISE * 0.7, RISE * 0.45));
    const blend = (rising: number, resting: number) => rising + (resting - rising) * settle;
    // Behind her as the camera sees it, whichever way that is.
    const away = Math.atan2(
      camera.position.x - node.parent!.matrixWorld.elements[12]!,
      camera.position.z - node.parent!.matrixWorld.elements[14]!,
    );
    const behind = blend(RISING.behind, RESTING.behind);
    node.position.set(
      Math.sin(away) * behind,
      blend(RISING.y * up - 1.6 * (1 - up), RESTING.y) + Math.sin(t * 1.3) * 0.04,
      Math.cos(away) * behind,
    );
    node.scale.setScalar(blend(RISING.size, RESTING.size) * (0.4 + 0.6 * up));
    node.quaternion.copy(camera.quaternion);
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.1);
    uniform(stone, "uPower").value = pulse * blend(1.15, 1);
    if (halo.current) halo.current.opacity = 0.5 * pulse * up;
    if (pool.current) pool.current.opacity = (0.3 + 0.35 * (1 - settle)) * pulse * up;
  });
  return (
    <>
      <group ref={root}>
        <mesh material={stone}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh position-z={-0.4} renderOrder={1}>
          <planeGeometry args={[4.6, 4.6]} />
          <AdditiveMaterial ref={halo} map={disc} color="#ff1c10" opacity={0} />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04} renderOrder={1}>
        <planeGeometry args={[4, 4]} />
        <AdditiveMaterial ref={pool} map={disc} color="#ff1c10" opacity={0} />
      </mesh>
    </>
  );
}
