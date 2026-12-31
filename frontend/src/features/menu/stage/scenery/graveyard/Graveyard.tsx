"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CircleGeometry, MeshStandardMaterial, type Group, type PointLight } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposal } from "../kit/dispose";
import { GroundDisc } from "../kit/Floor";
import { GrassTufts } from "../kit/GrassTufts";
import { ABOVE_FLOOR, dome, GROUND_RADIUS } from "../kit/geometry";
import { GroundMist, type MistLook, type MistPatch } from "../kit/GroundMist";
import { useInlay } from "../kit/inlay";
import { preloadProps, Prop, useFittedProp, usePropMesh } from "../kit/matchAssets";
import { useRefList } from "../kit/refs";
import { useStruck, type Struck } from "../kit/struck";
import { useNoiseTexture } from "../kit/textures";
import type { SceneryProps } from "../types";
import { Crows } from "./Crows";
import { DeadTree } from "./DeadTree";
import { DOWN, HEADSTONES, MOUNDS, UP, WAKE } from "./layout";
import { SoulLamp } from "./SoulLamp";
import { Souls } from "./Souls";
import { CRACKS, MOUND, SOIL } from "./textures";
import { callAt, heavedAt } from "./waking";

preloadProps(["gravestone", "lanternPost"]);

/** Dark mist patches on the ground, and pale wisps above them. */
const SHADOWS = 9;
const WISPS = 6;
const MIST: MistPatch[] = Array.from({ length: SHADOWS + WISPS }, (_, index) => {
  const wisp = index >= SHADOWS;
  return {
    radius: 0.35 + ((index * 0.37) % 0.75),
    angle: index * 2.4,
    speed: (wisp ? 0.07 : 0.04) * (index % 2 ? 1 : -1),
    size: wisp ? 0.5 + (index % 3) * 0.15 : 0.55 + (index % 4) * 0.12,
    height: wisp ? 0.05 + (index % 3) * 0.04 : 0.006 + index * 0.001,
    phase: index,
  };
});
const SHADOW_PATCHES = MIST.slice(0, SHADOWS);
const WISP_PATCHES = MIST.slice(SHADOWS);
const SHADOW_LOOK: MistLook = { colour: "#050605", opacity: 0.55, renderOrder: 2, breath: 0.5 };
const WISP_LOOK: MistLook = { colour: "#7d8a78", opacity: 0.1, renderOrder: 3, breath: 0.5 };

/** Soul light in the cracks: it runs out from under him as his arms go up, and gutters on once they are down. */
const SOULS = /* glsl */ `
  float woken = uStruck > 98.0 ? 0.0 : 1.0;
  float reached = smoothstep(reach - 0.12, reach + 0.12, uStruck / ${UP.toFixed(2)} * 1.15);
  float held = 1.0 - 0.72 * smoothstep(${DOWN.toFixed(2)}, ${(DOWN + 2.5).toFixed(2)}, uStruck);
  float gutter = 0.55 + 0.45 * noise(vec2(turn * 2.0 + reach * 5.0, uTime * 1.6));
  float lit = woken * reached * held * gutter * (1.0 - smoothstep(0.55, 0.95, reach));
  return mix(vec3(0.012, 0.01, 0.008), vec3(0.32, 0.95, 0.72), lit);
`;

/** The Necromancer's stage: graves under a moon, whose earth, stones, tree and crows all answer his raised arms. */
export function Graveyard({ intro, introSeconds }: SceneryProps) {
  return <Graves key={intro} introSeconds={introSeconds} />;
}

function Graves({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const struck = useStruck(introSeconds, WAKE);
  const soil = useNoiseTexture(SOIL);
  // The mounds take the bare grain: the track and its litter belong on the ground.
  const mounds = useNoiseTexture(MOUND);
  const skull = usePropMesh("skull");
  const cracks = useInlay(useCanvasTexture(CRACKS), SOULS, struck);
  const pieces = useMemo(
    () => ({
      crackDisc: new CircleGeometry(GROUND_RADIUS, 64).rotateX(-Math.PI / 2),
      earth: new MeshStandardMaterial({ map: soil, transparent: true, roughness: 1, depthWrite: false }),
      mound: new MeshStandardMaterial({ map: mounds, color: "#8a8279", roughness: 1 }),
      skull: Object.assign(skull.material.clone(), { color: skull.material.color.clone().multiplyScalar(0.6) }),
    }),
    [soil, mounds, skull.material],
  );
  useDisposal(pieces);

  return (
    <group>
      <GroundDisc material={pieces.earth} />
      <mesh geometry={pieces.crackDisc} material={cracks} position-y={0.002} />
      <DeadTree struck={struck} />
      <Crows struck={struck} />
      <Headstones struck={struck} />
      <Souls struck={struck} />
      <SoulLamp struck={struck} />
      <GrassTufts count={34} root="#14150c" tip="#6d6a48" outer={1.12} />
      {MOUNDS.map(({ x, z, turn }) => (
        <mesh key={x} material={pieces.mound} position={[x, -0.02, z]} rotation-y={turn} scale={[0.11, 0.045, 0.24]}>
          <sphereGeometry args={dome(20, 12)} />
        </mesh>
      ))}
      <group position={[-0.3, 0.02, 0.62]} rotation={[0.35, 0.7, 0.25]}>
        <Prop geometry={skull.geometry} material={pieces.skull} height={0.1} />
      </group>
      <GroundMist patches={SHADOW_PATCHES} look={SHADOW_LOOK} />
      <GroundMist patches={WISP_PATCHES} look={WISP_LOOK} />
      <SoulLight struck={struck} />
    </group>
  );
}

/** Headstones the dead push up out of the earth, one after another. */
function Headstones({ struck }: { struck: Struck }) {
  const gravestone = useFittedProp("gravestone");
  const material = useMemo(
    () => Object.assign(gravestone.material.clone(), { clippingPlanes: ABOVE_FLOOR }),
    [gravestone.material],
  );
  useDisposal(material);
  const [stones, bind] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    HEADSTONES.forEach(({ height, lean, tilt, turn }, index) => {
      const { sunk, shudder } = heavedAt(struck(), index);
      const stone = stones.current[index];
      if (!stone) return;
      stone.position.y = -0.03 - sunk * height * 0.85;
      stone.rotation.set(lean, turn, tilt * (1 - sunk) + Math.sin(t * 46 + index) * 0.03 * shudder);
    });
  });

  return HEADSTONES.map(({ x, z, height }, index) => (
    <group key={x} ref={bind(index)} position={[x, -0.03, z]} scale={height * 1.25}>
      <mesh geometry={gravestone.geometry} material={material} />
    </group>
  ));
}

/** The glow of the open earth on him, from below. */
function SoulLight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (light.current) light.current.intensity = callAt(struck()) * (1.5 + 0.35 * Math.sin(clock.elapsedTime * 9));
  });
  return <pointLight ref={light} position={[0, 0.12, 0.55]} color="#6fe8bd" distance={2.4} decay={2} />;
}
