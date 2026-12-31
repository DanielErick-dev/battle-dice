"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, type PointLight } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { seededRandom } from "@/game/domain/core/random";
import type { SceneryProps } from "../types";
import { GlowPoints, usePointBuffers } from "../kit/GlowPoints";
import { useInlay } from "../kit/inlay";
import { BlackFire, preloadProps, usePropMesh, useSoftDisc } from "../kit/matchAssets";
import { MirrorDais } from "../kit/MirrorDais";
import { rise } from "../kit/motion";
import { useStruck, type Struck } from "../kit/struck";
import { Crows } from "./Crows";
import { fireAt, lidAt } from "./genjutsu";
import { FIRES, TREES, WATER } from "./layout";
import { BLACK_BED, SEAL_SCRIPT } from "./painting";
import { SkyEye } from "./SkyEye";
import { SpiderLilies } from "./SpiderLilies";
import { Torii } from "./Torii";

preloadProps(["kageTree"]);

/** Her last hand seal opens. */
const SEAL_SECONDS = 3.2;

/** The script is unseen until the seal; then it's written from her feet outwards, and glows on like coals. */
const WRITTEN = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float written = full * smoothstep(0.05, -0.02, reach - uStruck * 1.05);
  float coal = noise(vec2(turn * 6.0, reach * 14.0 - uTime * 0.5));
  float fresh = exp(-pow((reach - uStruck * 1.05) * 7.0, 2.0)) * full;
  float heat = 0.025 + written * (0.2 + 0.4 * coal * coal + 0.7 * exp(-uStruck * 0.6));
  return mix(vec3(0.1, 0.0, 0.004), vec3(1.0, 0.09, 0.03), min(heat, 1.0)) * (0.25 + heat) + vec3(1.0, 0.4, 0.2) * fresh;
`;

const EMBER = new Color("#ff5a2c").multiplyScalar(1.8);
const EMBER_HEIGHT = 2.1;

/** Kage Rubra's stage: a torii in black water among red lilies; her last seal scatters the crows and opens the eye. */
export function BurningShrine({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, SEAL_SECONDS, intro);
  const bed = useCanvasTexture(BLACK_BED);
  const script = useCanvasTexture(SEAL_SCRIPT);
  const tree = usePropMesh("kageTree");
  const power = useRef(0);
  useFrame(() => void (power.current = fireAt(struck())));
  return (
    <group>
      <SkyEye struck={struck} />
      <MirrorDais
        dais={WATER}
        marble={bed}
        inlay={useInlay(script, WRITTEN, struck)}
        shine={24}
        soft={0.3}
        trim="#4a1512"
      />
      <Torii struck={struck} />
      <Crows struck={struck} />
      <SpiderLilies count={sparse ? 34 : 84} />
      {TREES.map(({ x, z, height, turn }) => (
        <mesh
          key={x}
          geometry={tree.geometry}
          material={tree.material}
          scale={height / 2}
          position={[x, height / 2 - 0.02, z]}
          rotation-y={turn}
        />
      ))}
      <BlackFire fires={FIRES} power={power} renderOrder={2} />
      <EyeLight struck={struck} />
      <Embers count={sparse ? 30 : 70} />
    </group>
  );
}

/** What the eye casts on everything under it. */
function EyeLight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (light.current) light.current.intensity = 0.4 + 3.2 * lidAt(struck(), clock.elapsedTime);
  });
  return <pointLight ref={light} position={[0, 1.3, -1.35]} color="#ff2412" distance={3.6} decay={2} />;
}

/** Sparks rising off the water, swirling wider the higher they climb. */
function Embers({ count }: { count: number }) {
  const disc = useSoftDisc();
  const embers = useMemo(() => {
    const random = seededRandom(89);
    return Array.from({ length: count }, () => ({
      x: (random() - 0.5) * 2.2,
      z: -0.9 + random() * 1.4,
      height: random() * EMBER_HEIGHT,
      speed: 0.18 + random() * 0.3,
      phase: random() * Math.PI * 2,
    }));
  }, [count]);
  const geometry = usePointBuffers(count, false);
  useFrame(({ clock }, delta) => {
    const positions = geometry.getAttribute("position");
    const t = clock.elapsedTime;
    embers.forEach((ember, index) => {
      ember.height = rise(ember.height, ember.speed * delta, EMBER_HEIGHT);
      const swirl = 0.03 + ember.height * 0.05;
      positions.setXYZ(
        index,
        ember.x + Math.sin(t * 1.4 + ember.phase) * swirl,
        ember.height,
        ember.z + Math.cos(t * 1.1 + ember.phase) * swirl,
      );
    });
    positions.needsUpdate = true;
  });
  return <GlowPoints geometry={geometry} map={disc} size={0.026} colour={EMBER} />;
}
