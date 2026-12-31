"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, type PointLight } from "three";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { seededRandom } from "@/game/domain/core/random";
import type { SceneryProps } from "../types";
import { useDisposables } from "@/features/characters/shared/disposal";
import { FallingPetals } from "../kit/FallingPetals";
import { GrassTufts } from "../kit/GrassTufts";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { usePropMesh } from "../kit/matchAssets";
import { useStruck, type Struck } from "../kit/struck";
import { Blossoms } from "./Blossoms";
import { ElderTree } from "./ElderTree";
import { Ferns } from "./Ferns";
import { Fireflies } from "./Fireflies";
import { DAIS, TREE } from "./layout";
import { Mushrooms } from "./Mushrooms";
import { MOSSED, TREE_SIGN } from "./painting";
import { Stag } from "./Stag";
import { Target } from "./Target";
import { sapAt } from "./waking";

/** The moment her arrow leaves the string. */
const SHOT_SECONDS = CHARACTERS.archer.bow.intro.releaseSeconds;

/** Sap in the carving: it creeps, and at the shot runs out along every bough to the leaves of the rim. */
const CARVED = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float reached = full * smoothstep(0.14, -0.05, reach - uStruck * 1.2);
  float creep = noise(vec2(reach * 9.0 - uTime * 0.7, turn * 3.0));
  float lit = 0.16 + 0.2 * creep + reached * (0.28 + 0.3 * creep + 0.5 * exp(-uStruck * 0.6));
  vec3 sap = mix(vec3(0.02, 0.09, 0.01), vec3(0.5, 0.95, 0.14), lit);
  return sap * (0.35 + lit) + vec3(0.75, 1.0, 0.4) * ring(reach) * full;
`;

/** The Elven Archer's stage: a mossy dais under an elder tree, with her stag; it all wakes when she shoots. */
export function ElvenGlade({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, SHOT_SECONDS, intro);
  const stone = useCanvasTexture(MOSSED);
  const sign = useCanvasTexture(TREE_SIGN);
  const arrow = usePropMesh("elvenArrow");
  return (
    <group>
      <MirrorDais dais={DAIS} marble={stone} inlay={useInlay(sign, CARVED, struck)} shine={7} trim="#5b6b2c" />
      <ElderTree leaves={sparse ? 1300 : 3400} struck={struck} />
      <Stag struck={struck} />
      <Saplight struck={struck} />
      <Target arrow={arrow} />
      <Mushrooms />
      <Ferns />
      <GrassTufts count={sparse ? 24 : 60} inner={0.86} outer={DAIS.radius} />
      <Blossoms count={sparse ? 24 : 54} struck={struck} />
      <FallingLeaves count={sparse ? 12 : 30} />
      <Fireflies />
    </group>
  );
}

/** The light of the sap on her, the stag and the leaves above. */
function Saplight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    if (light.current) light.current.intensity = sapAt(struck()) * 2.2;
  });
  return <pointLight ref={light} position={[-0.12, 1.25, -0.35]} color="#b8ff6c" distance={3} decay={2} />;
}

/** Leaves let go by the crown, now and then a golden one. */
function FallingLeaves({ count }: { count: number }) {
  const { leaf, green, leaves } = useMemo(() => {
    const random = seededRandom(19);
    const leaf = new BufferGeometry();
    leaf.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([0, -0.03, 0, -0.011, 0, 0.004, 0, 0, 0, 0.011, 0, 0.004, 0, 0.034, -0.006]),
        3,
      ),
    );
    leaf.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
    leaf.computeVertexNormals();
    return {
      leaf,
      green: new MeshStandardMaterial({ color: "#a9bf3c", emissive: "#3a4a08", side: DoubleSide, roughness: 0.7 }),
      leaves: Array.from({ length: count }, () => ({
        x: TREE.x - 0.4 + (random() - 0.5) * 1.5,
        z: TREE.z + 0.3 + (random() - 0.5) * 1.1,
        height: random() * 2.1,
        speed: 0.12 + random() * 0.14,
        phase: random() * Math.PI * 2,
        spin: 0.5 + random() * 1.6,
        flutter: { rate: 1 + random() * 1.5, phase: random() * Math.PI * 2 },
      })),
    };
  }, [count]);
  useDisposables(leaf);
  useDisposables(green);
  return <FallingPetals geometry={leaf} material={green} petals={leaves} top={2.1} />;
}
