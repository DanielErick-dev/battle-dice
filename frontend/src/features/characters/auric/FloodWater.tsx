"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useEffect } from "react";
import { Color, DoubleSide, Object3D, ShaderMaterial, type InstancedMesh } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { uniform } from "@/features/shared/three/uniform";

/** How far the water stands over the tile's top, and how much of the tile it covers. */
const WATER_RISE = 0.05;
const WATER_SIZE = TILE_SIZE * 0.96;
/** Room for the whole board's water in one draw. */
const MAX_TILES = 256;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    // Ripples drifting across the board in world space, so neighbouring tiles join into one stretch of water.
    float ripple = sin(vWorld.x * 3.1 + uTime * 1.6) * sin(vWorld.z * 2.7 - uTime * 1.3);
    float glint = smoothstep(0.82, 1.0, ripple);
    vec2 edge = abs(vUv - 0.5) * 2.0;
    float rim = smoothstep(0.82, 1.0, max(edge.x, edge.y));
    vec3 color = mix(uDeep, uShallow, 0.5 + 0.5 * ripple) + glint * 0.35 + rim * vec3(0.9, 0.75, 0.35) * 0.5;
    gl_FragColor = vec4(color, 0.72 + rim * 0.2);
  }
`;

/** Auric's flooded tiles: one sheet of rippling water over each, drawn together. */
export function FloodWater({ positions }: { positions: readonly Vec3[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new Color("#0e4f6e") },
          uShallow: { value: new Color("#2fb6d0") },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const place = new Object3D();
    positions.slice(0, MAX_TILES).forEach(([x, y, z], index) => {
      place.position.set(x, y + TILE_HEIGHT / 2 + WATER_RISE, z);
      place.rotation.set(-Math.PI / 2, 0, 0);
      place.updateMatrix();
      node.setMatrixAt(index, place.matrix);
    });
    node.count = Math.min(positions.length, MAX_TILES);
    node.instanceMatrix.needsUpdate = true;
  }, [positions]);
  useFrame(({ clock }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, material, MAX_TILES]} frustumCulled={false} renderOrder={1}>
      <planeGeometry args={[WATER_SIZE, WATER_SIZE]} />
    </instancedMesh>
  );
}
