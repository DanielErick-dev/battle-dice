"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef, useEffect } from "react";
import { DoubleSide, Object3D, ShaderMaterial, Vector2, type InstancedMesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { NOISE_GLSL } from "../../realm/glsl";
import { figurePositions } from "../../token/figureTrack";
import { LowDetailContext } from "../shared/detail";
import type { Placed } from "../shared/Instances";

/** Fog patches over the meadows (fewer on low quality), their size and how high they hang over the grass. */
const PATCHES = 26;
const PATCHES_LOW = 10;
const SIZE = { least: 7, more: 6 };
const HOVER = 0.3;
/** Patches never start closer than this, so overlapping ones don't stack into a white wall. */
const SPACING = 11;
/** A sheet this flat would slice through whoever stands in it: it parts round every figure. */
const FIGURES = 8;
const AWAY = 1e4;

const VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vBreath;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    // Each patch wanders round its spot and thickens and thins on its own slow clock, so the fog shifts over a match.
    float phase = float(gl_InstanceID) * 2.399;
    world.xz += vec2(sin(uTime * 0.021 + phase), cos(uTime * 0.017 + phase * 1.3)) * 4.0;
    vBreath = smoothstep(-0.3, 0.8, sin(uTime * 0.045 + phase));
    vWorld = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uFigures[${FIGURES}];
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vBreath;
  ${NOISE_GLSL}
  void main() {
    // A soft patch, torn by drifting noise so it creeps rather than sits.
    float edge = 1.0 - smoothstep(0.15, 0.5, length(vUv - 0.5));
    float wisps = fbm(vWorld * 0.18 + vec2(uTime * 0.035, uTime * 0.02));
    float alpha = edge * smoothstep(0.3, 0.75, wisps) * 0.3 * vBreath;
    for (int i = 0; i < ${FIGURES}; i++) alpha *= smoothstep(1.0, 3.2, distance(vWorld, uFigures[i]));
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
        uniforms: {
          uTime: { value: 0 },
          uFigures: { value: Array.from({ length: FIGURES }, () => new Vector2(AWAY, AWAY)) },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const patches = useMemo(() => spreadPatches(spots, low ? PATCHES_LOW : PATCHES), [spots, low]);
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
    const standing = figurePositions.values();
    for (const spot of uniform(material, "uFigures").value as Vector2[]) {
      const figure = standing.next().value;
      spot.set(figure?.x ?? AWAY, figure?.z ?? AWAY);
    }
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, material, PATCHES]} frustumCulled={false} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
    </instancedMesh>
  );
}

/** Up to `count` patches on random spots, each at least SPACING from the others. */
function spreadPatches(spots: readonly Placed[], count: number) {
  const random = seededRandom(211);
  const patches: (Placed & { size: number; turn: number })[] = [];
  for (let tries = 0; tries < count * 12 && patches.length < count; tries++) {
    const spot = spots[Math.floor(random() * spots.length)];
    if (!spot || patches.some((patch) => Math.hypot(patch.x - spot.x, patch.z - spot.z) < SPACING)) continue;
    patches.push({ ...spot, size: SIZE.least + random() * SIZE.more, turn: random() * Math.PI });
  }
  return patches;
}
