"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Mesh, type Group } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { PROPS, type PropId } from "@/features/characters/core/props";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { clipPlayer, preloadProps } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { roundAt, startledAt, type YardClip } from "./growing";
import { YARD } from "./layout";

preloadProps(["yardRooster", "yardHen", "yardChick"]);

/** How far one stride of the walk clip carries them, and how long it takes, in the model's own units and seconds. */
const STRIDE = { far: 0.4, seconds: 0.62 };
/** How tall each is modelled. */
const MADE = { yardRooster: 1.38, yardHen: 1.18, yardChick: 0.86 } as const;
/** Chicks take quick little steps. */
const HURRY = { yardRooster: 1, yardHen: 1, yardChick: 2.2 } as const;

/** The rooster, the hen and her chicks: scratching about his feet, sent flapping by the hoe. */
export function Yard({ struck }: { struck: Struck }) {
  return (
    <>
      <YardBird prop="yardRooster" index={0} {...YARD.rooster} struck={struck} />
      <YardBird prop="yardHen" index={1} {...YARD.hen} struck={struck} />
      {YARD.chicks.map((chick, index) => (
        <YardBird key={index} prop="yardChick" index={index + 2} {...chick} struck={struck} />
      ))}
    </>
  );
}

function YardBird({
  prop,
  index,
  height,
  stops,
  struck,
}: {
  prop: PropId & keyof typeof MADE;
  index: number;
  height: number;
  stops: readonly { x: number; z: number }[];
  struck: Struck;
}) {
  const { scene, animations } = useGLTF(PROPS[prop]);
  const { model, player } = useMemo(() => {
    const model = cloneSkinned(scene);
    model.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = true;
      boundLoosely(node);
    });
    return { model, player: clipPlayer<YardClip>(model, animations) };
  }, [scene, animations]);
  useEffect(() => () => player.release(), [player]);
  const bird = useRef<Group>(null);
  /** Its round stands still while it's busy with something else. */
  const strolled = useRef(0);
  const size = height / MADE[prop];
  const pace = ((STRIDE.far * size) / STRIDE.seconds) * HURRY[prop];

  useFrame((_, delta) => {
    const fright = startledAt(struck(), index, prop === "yardRooster");
    if (fright) player.play(fright.clip, { once: true, fade: 0.12 }, fright.key);
    else {
      strolled.current += delta;
      const { x, z, turn, walking } = roundAt(stops, pace, strolled.current + index * 1.3);
      if (stops.length > 1) {
        bird.current?.position.set(x, 0, z);
        bird.current?.rotation.set(0, turn, 0);
      }
      // Two pecks to a look around, each bird in its own time.
      const looking = (strolled.current + index * 2.9) % 14.4 > 8.4;
      player.play(walking ? "walk" : looking ? "idle" : "peck", { speed: walking ? HURRY[prop] : 1, fade: 0.25 });
    }
    player.update(delta);
  });
  return (
    <group ref={bird} position={[stops[0]!.x, 0, stops[0]!.z]} rotation-y={-0.75} scale={size}>
      <primitive object={model} />
    </group>
  );
}
