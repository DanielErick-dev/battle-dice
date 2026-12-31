"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { PointLight } from "three";
import { CHARACTERS } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture, useCanvasTextures } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Bulbs } from "./Bulbs";
import { CardFlock } from "./CardFlock";
import { ChipStacks } from "./ChipStacks";
import { Curtain } from "./Curtain";
import { Dice } from "./Dice";
import { FortuneWheel } from "./FortuneWheel";
import { DAIS } from "./layout";
import { CARD_LOOKS, HARLEQUIN, SUIT_INLAY } from "./textures";

/** Gold that glints as light sweeps round it; at the beat a ring of it runs out to the rim. */
const GILDED = /* glsl */ `
  float sweep = pow(0.5 + 0.5 * cos(turn * 2.0 - uTime * 0.9 + reach * 3.0), 12.0);
  float grain = 0.8 + 0.4 * noise(vec2(turn * 30.0, reach * 40.0));
  return vec3(0.78, 0.47, 0.13) * grain * (0.75 + 1.1 * sweep) + vec3(1.0, 0.62, 0.2) * ring(reach) * 2.4;
`;

/** The footlights round the front of the dais. */
const FOOTLIGHTS = Array.from({ length: 36 }, (_, index) => {
  const angle = (index / 35) * Math.PI;
  return [Math.cos(angle) * (DAIS.radius + 0.09), -DAIS.step + 0.03, Math.sin(angle) * (DAIS.radius + 0.09)] as const;
});

/** `colour` of each kind of chip, and where its stacks stand. */
const CHIPS = [
  {
    colour: "#b3122e",
    stacks: [
      { x: 0.8, z: 0.06, count: 13 },
      { x: 0.66, z: 0.42, count: 4 },
    ],
  },
  { colour: "#18151a", stacks: [{ x: 0.95, z: 0.14, count: 8 }] },
  { colour: "#e9e4da", stacks: [{ x: 0.82, z: 0.22, count: 5 }] },
  { colour: "#2b5fb8", stacks: [{ x: -0.98, z: 0.12, count: 9 }] },
];

/** The Crimson Jester's stage: a little theatre whose velvet flies open on a wheel of fortune, and cards on the wing. */
export function CardTable({ intro, introSeconds }: SceneryProps) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, CHARACTERS.jester.introCards.revealSeconds, intro);
  const lacquer = useCanvasTexture(HARLEQUIN);
  const suits = useCanvasTexture(SUIT_INLAY);
  const cards = useCanvasTextures(CARD_LOOKS);
  return (
    <>
      <MirrorDais dais={DAIS} marble={lacquer} inlay={useInlay(suits, GILDED, struck)} shine={7} />
      <Curtain struck={struck} />
      <FortuneWheel struck={struck} />
      <CardFlock faces={cards} count={sparse ? 7 : 14} struck={struck} />
      <Dice struck={struck} />
      <Bulbs places={FOOTLIGHTS} struck={struck} />
      {CHIPS.map(({ colour, stacks }) => (
        <ChipStacks key={colour} colour={colour} stacks={stacks} />
      ))}
      <Limelight struck={struck} />
    </>
  );
}

/** The stage's warm light on the velvet and the wheel, up full as the curtain opens. */
function Limelight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    const since = struck();
    if (light.current) light.current.intensity = since === null ? 2.5 : 4 + 6 * Math.exp(-since * 0.8);
  });
  return <pointLight ref={light} position={[0, 2.1, 0.1]} color="#ffc27a" distance={4.5} decay={2} />;
}
