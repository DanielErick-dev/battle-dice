"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef, useEffect } from "react";
import { DoubleSide, Object3D, ShaderMaterial, type InstancedMesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { NOISE_GLSL } from "../../realm/glsl";
import { LowDetailContext } from "../shared/detail";
import type { Placed } from "../shared/Instances";

/** Fog patches over the meadows (fewer on low quality), their size and how high they hang over the grass. */
const PATCHES = 26;
const PATCHES_LOW = 10;
const SIZE = { least: 7, more: 6 };
const HOVER = 0.3;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${NOISE_GLSL}
  void main() {
    // A soft patch, torn by drifting noise so it creeps rather than sits.
    float edge = 1.0 - smoothstep(0.15, 0.5, length(vUv - 0.5));
    float wisps = fbm(vWorld * 0.18 + vec2(uTime * 0.035, uTime * 0.02));
    float alpha = edge * smoothstep(0.25, 0.7, wisps) * 0.38;
    gl_FragColor = vec4(vec3(0.42, 0.47, 0.55), alpha);
  }
`;

/** Low fog creeping over the meadows in a few soft, torn patches (one draw). */
export function GroundFog({ spots }: { spots: readonly Placed[] }) {
  const low = useContext(LowDetailContext);
  const mesh = useRef<InstancedMesh>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const patches = useMemo(() => {
    const random = seededRandom(211);
    const count = Math.min(spots.length, low ? PATCHES_LOW : PATCHES);
    return Array.from({ length: count }, () => spots[Math.floor(random() * spots.length)]).flatMap((spot) =>
      spot ? [{ ...spot, size: SIZE.least + random() * SIZE.more, turn: random() * Math.PI }] : [],
    );
  }, [spots, low]);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const place = new Object3D();
    patches.forEach((patch, index) => {
      place.position.set(patch.x, patch.y + HOVER, patch.z);
      place.rotation.set(-Math.PI / 2, 0, patch.turn);
      place.scale.setScalar(patch.size);
      place.updateMatrix();
      node.setMatrixAt(index, place.matrix);
    });
    node.count = patches.length;
    node.instanceMatrix.needsUpdate = true;
  }, [patches]);
  useFrame(({ clock }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, material, PATCHES]} frustumCulled={false} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
    </instancedMesh>
  );
}
