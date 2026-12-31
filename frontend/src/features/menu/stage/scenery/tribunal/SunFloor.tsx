"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { ShaderMaterial } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposal } from "../kit/dispose";
import { MirrorDais } from "../kit/MirrorDais";
import { DAIS } from "./layout";
import { NIGHT_MARBLE, SUN_INLAY } from "./painting";

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/** Gold leaf that a slow sunbeam sweeps round, and a ring of light that runs out from where her sword strikes. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D uMask;
  uniform float uTime, uStruck;
  varying vec2 vAt;
  void main() {
    float gold = texture2D(uMask, vAt).r;
    vec2 from = vAt - 0.5;
    float reach = length(from) * 2.0;
    float turn = atan(from.y, from.x);
    float beam = pow(0.5 + 0.5 * cos(turn - uTime * 0.35), 10.0) + 0.6 * pow(0.5 + 0.5 * cos(turn * 2.0 + uTime * 0.23), 14.0);
    float ring = exp(-pow((reach - uStruck * 1.1) * 6.0, 2.0)) * exp(-uStruck * 0.9);
    vec3 colour = vec3(0.72, 0.47, 0.16) * (0.75 + beam * 0.9) + vec3(1.0, 0.72, 0.3) * (beam * 0.35 + ring * 2.4);
    gl_FragColor = vec4(colour, gold);
    #include <colorspace_fragment>
  }
`;

/** Her dais of night-blue marble with a golden sun set in it. `struck` reads the seconds since the ground shook. */
export function SunFloor({ struck }: { struck: () => number | null }) {
  const marble = useCanvasTexture(NIGHT_MARBLE);
  const mask = useCanvasTexture(SUN_INLAY);
  const inlay = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uMask: { value: mask }, uTime: { value: 0 }, uStruck: { value: 99 } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [mask],
  );
  useDisposal(inlay);
  useFrame(({ clock }) => {
    uniform(inlay, "uTime").value = clock.elapsedTime;
    uniform(inlay, "uStruck").value = struck() ?? 99;
  });
  return <MirrorDais dais={DAIS} marble={marble} inlay={inlay} shine={30} />;
}
