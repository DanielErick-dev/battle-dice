"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CircleGeometry, CylinderGeometry, MeshStandardMaterial, ShaderMaterial } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposal } from "../kit/dispose";
import { spike } from "../kit/motion";
import { DAIS } from "./layout";
import { INLAY, MARBLE } from "./painting";

/** Gold set in the marble, a crimson light running round it and out from the middle with her heartbeat. */
const INLAY_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const INLAY_FRAGMENT = /* glsl */ `
  uniform sampler2D uMask;
  uniform float uTime, uBeat;
  varying vec2 vAt;
  void main() {
    float gold = texture2D(uMask, vAt).r;
    vec2 from = vAt - 0.5;
    float out_ = length(from) * 2.0;
    float turn = atan(from.y, from.x) / 6.2832;
    float runner = pow(fract(turn * 2.0 - uTime * 0.09 + out_ * 0.4), 6.0);
    float ring = exp(-pow((out_ - fract(uTime * 0.38) * 1.3) * 7.0, 2.0));
    float light = 0.25 + runner * 1.4 + ring * 0.9 + uBeat * 0.5;
    vec3 colour = vec3(0.62, 0.36, 0.11) + vec3(1.5, 0.12, 0.2) * light;
    gl_FragColor = vec4(colour, gold);
    #include <colorspace_fragment>
  }
`;

/** Her dais of polished black marble: two steps and the way in behind the arch; it mirrors her unless effects are low. */
export function MirrorFloor() {
  const mirrors = usePreference(preferences.effectsQuality) === "high";
  const marble = useCanvasTexture(MARBLE);
  const mask = useCanvasTexture(INLAY);
  const geometries = useMemo(
    () => ({
      top: new CircleGeometry(DAIS.radius, 96),
      inlay: new CircleGeometry(DAIS.radius * 0.97, 96).rotateX(-Math.PI / 2),
      rim: new CylinderGeometry(DAIS.radius, DAIS.radius, DAIS.step, 96, 1, true),
      trim: new CylinderGeometry(DAIS.radius + 0.004, DAIS.radius + 0.004, 0.014, 96, 1, true),
      step: new CylinderGeometry(DAIS.lower, DAIS.lower, DAIS.step, 96),
    }),
    [],
  );
  useDisposal(geometries);
  const materials = useMemo(
    () => ({
      stone: new MeshStandardMaterial({ map: marble, roughness: 0.28, metalness: 0.2 }),
      gold: new MeshStandardMaterial({ color: "#c98f3c", roughness: 0.3, metalness: 0.75 }),
      inlay: new ShaderMaterial({
        uniforms: { uMask: { value: mask }, uTime: { value: 0 }, uBeat: { value: 0 } },
        vertexShader: INLAY_VERTEX,
        fragmentShader: INLAY_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    }),
    [marble, mask],
  );
  useDisposal(materials);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    uniform(materials.inlay, "uTime").value = t;
    // Two quick throbs, then rest.
    uniform(materials.inlay, "uBeat").value = spike(t, 2.4, 0, 6) + 0.6 * spike(t, 2.4, -0.9, 6);
  });

  return (
    <>
      {/* Laid flat by the mesh: the reflector takes the geometry's +Z for its normal. */}
      <mesh geometry={geometries.top} rotation-x={-Math.PI / 2} receiveShadow>
        {mirrors ? (
          <MeshReflectorMaterial
            map={marble}
            resolution={512}
            blur={[160, 60]}
            mixBlur={0.5}
            mixStrength={42}
            mirror={0.5}
            roughness={0.35}
            metalness={0.3}
          />
        ) : (
          <primitive object={materials.stone} attach="material" />
        )}
      </mesh>
      <mesh geometry={geometries.inlay} material={materials.inlay} position-y={0.003} />
      <mesh geometry={geometries.rim} material={materials.stone} position-y={-DAIS.step / 2} />
      <mesh geometry={geometries.trim} material={materials.gold} position-y={-0.012} />
      <mesh geometry={geometries.step} material={materials.stone} position-y={-DAIS.step * 1.5} />
      {/* Where she stands before the curtains open. */}
      <mesh material={materials.stone} position={[0, -DAIS.step / 2 - 0.002, -1.75]}>
        <boxGeometry args={[1.1, DAIS.step, 0.9]} />
      </mesh>
    </>
  );
}
