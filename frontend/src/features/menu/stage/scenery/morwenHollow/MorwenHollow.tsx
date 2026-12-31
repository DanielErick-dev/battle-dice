"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, CylinderGeometry, MeshStandardMaterial, SphereGeometry, type Sprite } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import type { SceneryProps } from "../types";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GrassTufts } from "../kit/GrassTufts";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useSoftDisc } from "../kit/matchAssets";
import { Scattered } from "../kit/Scattered";
import { useStruck } from "../kit/struck";
import { Beasts } from "./Beasts";
import { BloodMoon } from "./BloodMoon";
import { Cauldron } from "./Cauldron";
import { DeadTree } from "./DeadTree";
import { glowSprite } from "./glow";
import { DAIS, MUSHROOMS, SPORE_GLOWS } from "./layout";
import { BLACK_EARTH, VEINS } from "./painting";
import { paintToadstoolCap } from "./textures";

/** Her raised staff comes down on the ground. */
const STRIKE_SECONDS = 1.35;

/** Blood seeps in the cracks like a slow pulse; at the strike it's driven out to the rim. */
const BLEEDING = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float reached = full * smoothstep(0.12, -0.05, reach - uStruck * 1.3);
  float flow = noise(vec2(reach * 12.0 - uTime * 0.9, turn * 4.0));
  float beat = pow(0.5 + 0.5 * sin(uTime * 1.9 - reach * 5.0), 6.0);
  float heat = 0.1 + 0.12 * flow + 0.12 * beat + reached * (0.22 + 0.3 * flow + 0.22 * beat + 0.6 * exp(-uStruck * 0.7));
  return mix(vec3(0.12, 0.0, 0.004), vec3(1.0, 0.05, 0.04), heat) * (0.4 + heat) + vec3(1.0, 0.22, 0.16) * ring(reach) * full;
`;

/** Morwen's stage: a hollow under the Crimson Moon, a dead tree, a cauldron, and her three beasts at home in it. */
export function MorwenHollow({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, STRIKE_SECONDS, intro);
  const earth = useCanvasTexture(BLACK_EARTH);
  const veins = useCanvasTexture(VEINS);
  return (
    <group>
      <BloodMoon struck={struck} />
      <MirrorDais dais={DAIS} marble={earth} inlay={useInlay(veins, BLEEDING, struck)} shine={11} trim="#3a1014" />
      <DeadTree struck={struck} />
      <Beasts struck={struck} />
      <Cauldron struck={struck} />
      <Toadstools />
      <GrassTufts count={sparse ? 16 : 40} root="#0d0708" tip="#5a1c1e" inner={0.84} outer={DAIS.radius} />
    </group>
  );
}

/** Red toadstools in clumps, a breath of light over each. */
function Toadstools() {
  const caps = useCanvasTexture({ size: 128, draw: paintToadstoolCap, seed: 5 });
  const disc = useSoftDisc();
  const parts = useMemo(
    () => ({
      stem: new CylinderGeometry(0.22, 0.32, 1, 8).translate(0, 0.5, 0),
      dome: new SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2),
      pale: new MeshStandardMaterial({ color: "#d8cdb8", roughness: 0.8 }),
      red: new MeshStandardMaterial({
        map: caps,
        roughness: 0.45,
        emissive: "#ff1f2e",
        emissiveMap: caps,
        emissiveIntensity: 0.3,
      }),
      spore: glowSprite(disc, new Color("#ff3040"), 0.14),
    }),
    [caps, disc],
  );
  useDisposables(parts);
  const { stems, domes } = useMemo(
    () => ({
      stems: MUSHROOMS.map(({ x, z, cap, height, lean }) => ({ x, z, lean, size: [cap, height, cap] as const })),
      domes: MUSHROOMS.map(({ x, z, cap, height, lean }) => ({
        x: x - Math.sin(lean) * height * 0.92,
        y: Math.cos(lean) * height * 0.92,
        z,
        lean,
        size: [cap, cap * 0.62, cap] as const,
      })),
    }),
    [],
  );
  const glows = useRef<(Sprite | null)[]>([]);
  useFrame(({ clock }) => {
    SPORE_GLOWS.forEach(({ size }, index) =>
      glows.current[index]?.scale.setScalar(size * (1 + 0.18 * Math.sin(clock.elapsedTime * 0.9 + index * 1.3))),
    );
  });
  return (
    <>
      <Scattered geometry={parts.stem} material={parts.pale} things={stems} />
      <Scattered geometry={parts.dome} material={parts.red} things={domes} />
      {SPORE_GLOWS.map(({ x, z }, index) => (
        <sprite
          key={`${x}:${z}`}
          ref={(sprite) => void (glows.current[index] = sprite)}
          material={parts.spore}
          position={[x, 0.07, z]}
        />
      ))}
    </>
  );
}
