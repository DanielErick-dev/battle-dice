"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { ShaderMaterial } from "three";
import { useDisposable } from "../shared/disposal";

const VERTEX = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
/** Black fire darkens the ground it stands on, and its edges throw an unsteady red light past that shadow. */
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vPlace;
  void main() {
    float away = length(vPlace);
    float flicker = 0.78 + 0.12 * sin(uTime * 7.3) + 0.1 * sin(uTime * 11.7 + 1.3) * sin(uTime * 3.1);
    float shadow = (1.0 - smoothstep(0.15, 0.75, away)) * 0.72;
    float light = pow(max(1.0 - away, 0.0), 2.0) * smoothstep(0.2, 0.62, away) * flicker;
    gl_FragColor = vec4(vec3(1.0, 0.07, 0.04) * light * 0.42, shadow) * uPower;
    #include <colorspace_fragment>
  }
`;

/** The shadow and the light black fire casts on flat ground, `radius` around. No real light: one would recompile the scene. */
export function FireLight({ radius, power }: { radius: number; power?: RefObject<number> }) {
  const material = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
          transparent: true,
          depthWrite: false,
          premultipliedAlpha: true,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      [],
    ),
  );
  const shown = useRef(material);
  useEffect(() => void (shown.current = material), [material]);
  useFrame(({ clock }) => {
    const { uTime, uPower } = shown.current.uniforms;
    uTime!.value = clock.elapsedTime;
    uPower!.value = power?.current ?? 1;
  });
  return (
    <mesh material={material} renderOrder={1} rotation-x={-Math.PI / 2} scale={radius}>
      <circleGeometry args={[1, 40]} />
    </mesh>
  );
}
