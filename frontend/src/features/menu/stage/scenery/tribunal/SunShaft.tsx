"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, CylinderGeometry, DoubleSide, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GlowPoints, usePointBuffers } from "../kit/GlowPoints";
import { useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import { rise, wave } from "../kit/motion";

const HEIGHT = 3;
const TOP = 0.42;
const FOOT = 1.15;
const DUST = new Color("#ffdf9e").multiplyScalar(1.1);

const VERTEX = /* glsl */ `
  varying vec2 vAt;
  varying float vFacing;
  void main() {
    vAt = uv;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-seen.xyz)));
    gl_Position = projectionMatrix * seen;
  }
`;
/** Soft at its sides, thinning towards the floor, with slow streaks as if clouds passed far above. */
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vAt;
  varying float vFacing;
  ${GLSL_NOISE}
  void main() {
    float streak = noise(vec2(vAt.x * 26.0, uTime * 0.12)) * 0.6 + noise(vec2(vAt.x * 9.0 + 4.0, uTime * 0.07)) * 0.6;
    float light = pow(vFacing, 2.2) * smoothstep(0.0, 0.55, vAt.y) * smoothstep(1.0, 0.8, vAt.y) * streak;
    // Its light in the alpha: the stage is see-through, and an opaque glow would black out the page behind it.
    gl_FragColor = vec4(1.0, 0.8, 0.46, light * 0.2);
  }
`;

/** Sunlight falling on her from an opening high above, dust adrift in it. */
export function SunShaft({ dust }: { dust: number }) {
  const disc = useSoftDisc();
  const shaft = useMemo(
    () => ({
      geometry: new CylinderGeometry(TOP, FOOT, HEIGHT, 48, 1, true),
      material: new ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: DoubleSide,
        ...GLOW,
      }),
    }),
    [],
  );
  useDisposables(shaft);
  const specks = useMemo(() => {
    const random = seededRandom(9);
    return Array.from({ length: dust }, () => ({
      angle: random() * Math.PI * 2,
      out: Math.sqrt(random()),
      height: random() * HEIGHT,
      speed: 0.02 + random() * 0.05,
      phase: random() * 9,
    }));
  }, [dust]);
  const points = usePointBuffers(dust, false);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    uniform(shaft.material, "uTime").value = t;
    const position = points.getAttribute("position");
    specks.forEach((speck, index) => {
      speck.height = rise(speck.height, speck.speed * Math.min(delta, 0.1), HEIGHT);
      const out = speck.out * (FOOT + (TOP - FOOT) * (speck.height / HEIGHT)) * 0.9;
      const angle = speck.angle + t * 0.05;
      position.setXYZ(
        index,
        Math.cos(angle) * out + wave(t, 0.04, 0.5, speck.phase),
        speck.height,
        Math.sin(angle) * out + wave(t, 0.04, 0.4, speck.phase * 2),
      );
    });
    position.needsUpdate = true;
  });

  return (
    <>
      <mesh geometry={shaft.geometry} material={shaft.material} position-y={HEIGHT / 2} renderOrder={3} />
      <GlowPoints geometry={points} map={disc} size={0.022} colour={DUST} />
    </>
  );
}
