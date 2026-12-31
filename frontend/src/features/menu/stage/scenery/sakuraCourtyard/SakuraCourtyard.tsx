"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, MeshStandardMaterial, type Group, type PointLight } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { FallingPetals, type Crown } from "./FallingPetals";
import { Notebook } from "./Notebook";
import { DAIS, NOTEBOOK_SIZE, TREES } from "./layout";
import { paintNotebookPage } from "./textures";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import { wallAt, hatchedAt } from "./blaze";
import { Butterflies } from "../kit/Butterflies";
import { EmberTrees } from "./EmberTrees";
import { FireWall } from "./FireWall";
import { FIRE_SIGN, PAVING } from "./painting";
import { StoneLantern } from "./StoneLantern";
import { SmoulderingCorner } from "./SmoulderingPage";
import { CHARACTERS } from "@/features/characters";
import type { SceneryProps } from "../types";
import { itemAt } from "@/features/shared/collections/items";

/** Burnt paper with its edge and veins still alight. */
const EMBER_WINGS = /* glsl */ `
  float veins = pow(1.0 - abs(sin(atan(vAt.y - 0.5, vAt.x + 0.05) * 9.0)), 5.0);
  float edge = smoothstep(0.34, 0.03, shape);
  float heat = clamp(edge + veins * 0.7 + 0.25 * noise(vAt * 6.0 - uTime * 0.8), 0.0, 1.0);
  color = mix(vec3(0.16, 0.01, 0.0), vec3(1.0, 0.24, 0.02), smoothstep(0.1, 0.6, heat));
  color = mix(color, vec3(1.0, 0.72, 0.28), smoothstep(0.7, 1.0, heat));
`;

/** The snap of his fingers in his intro, which sets it all alight. */
const SNAP_SECONDS = CHARACTERS.akane.introChair.snapSeconds;

/** The crown of each tree, where its petals fall from: tall and narrow, about 0.75 of the way up. */
const CROWNS: readonly Crown[] = TREES.map(({ x, z, height }) => ({ x, y: height * 0.7, z, radius: height * 0.24 }));

/** Banked embers in the carving until the snap; then fire runs out along it, and it burns on. */
const CARVED = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float reached = full * smoothstep(0.12, -0.05, reach - uStruck * 1.7);
  float crawl = noise(vec2(turn * 4.0 + reach * 5.0, reach * 11.0 - uTime * 0.9));
  float quick = noise(vec2(turn * 15.0, reach * 30.0 - uTime * 2.2));
  float heat = clamp(0.1 + 0.16 * crawl + reached * (0.35 + 0.55 * crawl + 0.35 * (quick - 0.4) + 0.6 * exp(-uStruck * 0.7)), 0.0, 1.0);
  vec3 fire = mix(vec3(0.1, 0.008, 0.0), vec3(1.0, 0.18, 0.01), smoothstep(0.1, 0.6, heat));
  return mix(fire, vec3(1.0, 0.62, 0.16), smoothstep(0.7, 1.0, heat)) + vec3(1.0, 0.35, 0.05) * ring(reach) * full;
`;

/** Akane's stage: a courtyard of cherry trees where everything catches at the snap of his fingers. */
export function SakuraCourtyard({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, SNAP_SECONDS, intro);
  const paving = useCanvasTexture(PAVING);
  const sign = useCanvasTexture(FIRE_SIGN);
  const page = useCanvasTexture({ size: 128, draw: paintNotebookPage, seed: 7 });
  const materials = useMemo(
    () => ({
      page: new MeshStandardMaterial({ map: page, roughness: 0.9, side: DoubleSide }),
      paper: new MeshStandardMaterial({ color: "#efe9dc", roughness: 0.9 }),
      covers: ["#f4a6c6", "#9cc3e8", "#c7b3e6"].map((color) => new MeshStandardMaterial({ color, roughness: 0.7 })),
      pencil: new MeshStandardMaterial({ color: "#f2c14e", roughness: 0.6 }),
      lead: new MeshStandardMaterial({ color: "#d9b38c", roughness: 0.8 }),
    }),
    [page],
  );
  useEffect(
    () => () =>
      Object.values(materials)
        .flat()
        .forEach((material) => material.dispose()),
    [materials],
  );
  const leaf = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // A page lifting in the evening breeze and settling back.
    if (leaf.current) leaf.current.rotation.z = 0.04 + 0.6 * Math.max(0, Math.sin(t * 0.7)) ** 3;
  });

  return (
    <group>
      <MirrorDais dais={DAIS} marble={paving} inlay={useInlay(sign, CARVED, struck)} shine={9} trim="#5a2a18" />
      <EmberTrees struck={struck} />
      <FallingPetals crowns={CROWNS} intro={intro} snapSeconds={SNAP_SECONDS} />
      <FireWall struck={struck} />
      <Butterflies count={sparse ? 12 : 26} struck={struck} hatchedAt={hatchedAt} wings={EMBER_WINGS} />
      <Firelight struck={struck} />
      <StoneLantern />
      {/* An open notebook, one page lifting. */}
      <group position={[0.44, 0, 0.3]} rotation-y={-0.5}>
        <mesh material={materials.covers[0]} position-y={0.004}>
          <boxGeometry args={[NOTEBOOK_SIZE[0] * 2 + 0.01, 0.008, NOTEBOOK_SIZE[1] + 0.01]} />
        </mesh>
        <mesh material={materials.page} position={[-NOTEBOOK_SIZE[0] / 2, 0.011, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={NOTEBOOK_SIZE} />
        </mesh>
        <group ref={leaf} position-y={0.012}>
          <mesh material={materials.page} position-x={NOTEBOOK_SIZE[0] / 2} rotation-x={-Math.PI / 2}>
            <planeGeometry args={NOTEBOOK_SIZE} />
          </mesh>
        </group>
        <group position={[NOTEBOOK_SIZE[0] * 0.95, 0.012, NOTEBOOK_SIZE[1] / 2]}>
          <SmoulderingCorner width={0.06} seed={1.3} />
        </group>
        <group position={[0.02, 0.008, 0.13]} rotation={[0, 0.3, Math.PI / 2]}>
          <mesh material={materials.pencil}>
            <cylinderGeometry args={[0.006, 0.006, 0.14, 6]} />
          </mesh>
          <mesh material={materials.lead} position-y={0.08}>
            <coneGeometry args={[0.006, 0.02, 6]} />
          </mesh>
        </group>
      </group>
      {/* Two closed notebooks in a pile, and a loose page. */}
      <group position={[-0.5, 0, 0.36]} rotation-y={0.7}>
        <Notebook cover={itemAt(materials.covers, 1)} paper={materials.paper} level={0} />
        <Notebook cover={itemAt(materials.covers, 2)} paper={materials.paper} level={1} />
      </group>
      <group position={[0.36, 0, -0.42]} rotation-y={2.6}>
        <mesh material={materials.page} position-y={0.004} rotation-x={-Math.PI / 2}>
          <planeGeometry args={NOTEBOOK_SIZE} />
        </mesh>
        <group position={[NOTEBOOK_SIZE[0] / 2, 0.004, -NOTEBOOK_SIZE[1] / 2]}>
          <SmoulderingCorner width={0.08} seed={5.7} />
        </group>
      </group>
    </group>
  );
}

/** The fire's light on him and on the trees. */
function Firelight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current)
      light.current.intensity = 0.8 + wallAt(struck()) * (9 + Math.sin(t * 9) + 0.8 * Math.sin(t * 17));
  });
  return <pointLight ref={light} position={[0, 0.9, -0.75]} color="#ff7a2c" distance={3.6} decay={2} />;
}
