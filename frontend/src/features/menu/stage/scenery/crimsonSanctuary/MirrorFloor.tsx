"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { ShaderMaterial } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { MirrorDais } from "../kit/MirrorDais";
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

/** Her dais of polished black marble, and the way in behind the arch. */
export function MirrorFloor() {
  const marble = useCanvasTexture(MARBLE);
  const mask = useCanvasTexture(INLAY);
  const inlay = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uMask: { value: mask }, uTime: { value: 0 }, uBeat: { value: 0 } },
        vertexShader: INLAY_VERTEX,
        fragmentShader: INLAY_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [mask],
  );
  useDisposables(inlay);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    uniform(inlay, "uTime").value = t;
    // Two quick throbs, then rest.
    uniform(inlay, "uBeat").value = spike(t, 2.4, 0, 6) + 0.6 * spike(t, 2.4, -0.9, 6);
  });

  return (
    <MirrorDais dais={DAIS} marble={marble} inlay={inlay}>
      {(stone) => (
        // Where she stands before the curtains open.
        <mesh material={stone} position={[0, -DAIS.step / 2 - 0.002, -1.75]}>
          <boxGeometry args={[1.1, DAIS.step, 0.9]} />
        </mesh>
      )}
    </MirrorDais>
  );
}
