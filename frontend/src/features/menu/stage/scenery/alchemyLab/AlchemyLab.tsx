"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, SpriteMaterial, type PointLight, type Sprite } from "three";
import { CHARACTERS } from "@/features/characters";
import { useDisposal } from "../kit/dispose";
import { FlickerSprite } from "../kit/FlickerSprite";
import { preloadProps, useFittedProp, useSoftDisc } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import { useRefList } from "../kit/refs";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Fumes } from "./Fumes";
import { CAULDRON, GLOWCAPS } from "./layout";
import { Ouroboros } from "./Ouroboros";

preloadProps(["alchemyCircle", "alchemyCounter", "alchemySanctuary", "alchemyCauldron", "islandGlowcaps"]);

/** The vial's brew runs into the cauldron this far into her intro. */
const POURED = CHARACTERS.alchemist.introPourSeconds;
/** The flame on the counter's candle. */
const CANDLE = { x: -1.0, y: 0.52, z: 0.05 };
const CANDLE_FLICKER = { slow: [0.1, 3.1], fast: [0.07, 17] } as const;

/** The Meshy ritual circle: its raised middle sunk level with the floor she stands on, its standing rim around her. */
const CIRCLE = { diameter: 2.7, platform: 0.24 / 1.12 };
/** The Meshy counter at her left, turned to face her. */
const COUNTER = { x: -0.8, z: 0.22, turn: Math.PI / 2 - 0.25, width: 0.99 };
/** The alchemist's sanctuary behind her, and the cauldron at her right. */
const SANCTUARY = { x: -0.45, z: -0.85, turn: 0.35, height: 1.25 };
const BREW = new Color("#3dff9a");
/** Bubbles of glow rising off the brew: how many and how long each takes. */
const BUBBLES = 7;
const BUBBLE_SECONDS = 1.8;

/** The Emerald Alchemist's stage: a ritual circle, her counter, her sanctuary, and a cauldron with a serpent in its brew. */
export function AlchemyLab({ intro, introSeconds }: SceneryProps) {
  return <Lab key={intro} introSeconds={introSeconds} />;
}

function Lab({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const struck = useStruck(introSeconds, POURED);
  const glowcaps = useFittedProp("islandGlowcaps");
  const circle = useFittedProp("alchemyCircle");
  const counter = useFittedProp("alchemyCounter");
  const sanctuary = useFittedProp("alchemySanctuary");
  const cauldron = useFittedProp("alchemyCauldron");
  const disc = useSoftDisc();
  const circleScale = CIRCLE.diameter / Math.max(circle.size[0], circle.size[2]);
  const counterScale = COUNTER.width / counter.size[0];
  // One each: every bubble fades on its own.
  const glows = useMemo(
    () =>
      Array.from(
        { length: BUBBLES },
        () =>
          new SpriteMaterial({
            map: disc,
            color: BREW.clone().multiplyScalar(1.6),
            ...HOT_GLOW,
          }),
      ),
    [disc],
  );
  useDisposal(glows);
  const candle = useMemo(() => new SpriteMaterial({ map: disc, color: "#ffb24a", ...HOT_GLOW }), [disc]);
  useDisposal(candle);
  const [bubbles, bindBubble] = useRefList<Sprite>();
  const light = useRef<PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    const boil = since === null ? 0 : Math.exp(-since * 0.8);
    if (light.current) light.current.intensity = 2.4 + 5 * boil + 0.4 * Math.sin(t * 3.1) + 0.2 * Math.sin(t * 7.3);
    bubbles.current.forEach((bubble, index) => {
      if (!bubble) return;
      const progress = (t / BUBBLE_SECONDS + index / BUBBLES) % 1;
      const angle = index * 2.4;
      bubble.position.set(Math.cos(angle) * 0.12, CAULDRON.height * 0.85 + progress * 0.35, Math.sin(angle) * 0.12);
      bubble.scale.setScalar(0.07 * (1 - progress) + 0.02);
      bubble.material.opacity = 1 - progress;
    });
  });

  return (
    <group>
      <mesh
        geometry={circle.geometry}
        material={circle.material}
        position-y={-CIRCLE.platform * circleScale + 0.004}
        scale={circleScale}
        receiveShadow
      />
      <mesh
        geometry={counter.geometry}
        material={counter.material}
        position={[COUNTER.x, 0, COUNTER.z]}
        rotation-y={COUNTER.turn}
        scale={counterScale}
        castShadow
      />
      <mesh
        geometry={sanctuary.geometry}
        material={sanctuary.material}
        position={[SANCTUARY.x, 0, SANCTUARY.z]}
        rotation-y={SANCTUARY.turn}
        scale={SANCTUARY.height}
        castShadow
      />
      <group position={[CAULDRON.x, 0, CAULDRON.z]} rotation-y={CAULDRON.turn}>
        <mesh geometry={cauldron.geometry} material={cauldron.material} scale={CAULDRON.height} castShadow />
        <pointLight ref={light} position-y={CAULDRON.height * 1.1} color={BREW} distance={2.2} decay={1.6} />
        {glows.map((material, index) => (
          <sprite key={index} ref={bindBubble(index)} material={material} />
        ))}
      </group>
      {GLOWCAPS.map(({ x, z, height, turn }) => (
        <mesh
          key={x}
          geometry={glowcaps.geometry}
          material={glowcaps.material}
          position={[x, 0, z]}
          rotation-y={turn}
          scale={height}
        />
      ))}
      <FlickerSprite
        material={candle}
        look={CANDLE_FLICKER}
        shape={{ kind: "stretch", width: 0.07, height: 0.13 }}
        position={[CANDLE.x, CANDLE.y, CANDLE.z]}
      />
      <pointLight
        position={[CANDLE.x + 0.1, CANDLE.y + 0.12, CANDLE.z + 0.1]}
        color="#ffa04a"
        intensity={1.1}
        distance={1.4}
        decay={2}
      />
      {/* A soft front light: her black hood and leathers are lost without it. */}
      <pointLight position={[-0.4, 1.9, 1.7]} color="#d6ffe6" intensity={5} distance={5} decay={2} />
      <Fumes struck={struck} />
      <Ouroboros struck={struck} />
    </group>
  );
}
