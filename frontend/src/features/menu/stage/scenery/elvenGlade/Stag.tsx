"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, Mesh, MeshStandardMaterial } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { PROPS } from "@/features/characters/core/props";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { useDisposables } from "@/features/characters/shared/disposal";
import { clipPlayer, preloadProps } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { STAG } from "./layout";
import { sapAt, stagClip, type StagClip } from "./waking";

preloadProps(["woodlandStag"]);

/** How tall the model is made, to the tips of its antlers. */
const MODEL_HEIGHT = 2.74;
const BUD = new Color("#b6ff6a");
const EYE = new Color("#0c1408");

/** Her white stag, its antlers living branches: it grazes until she shoots, then lifts its head and bows to her. */
export function Stag({ struck }: { struck: Struck }) {
  const { scene, animations } = useGLTF(PROPS.woodlandStag);
  const { model, player, materials, light } = useMemo(() => {
    const model = cloneSkinned(scene);
    const buds = new MeshStandardMaterial({ color: "#20300f", emissive: BUD, toneMapped: false });
    const eyes = new MeshStandardMaterial({ color: EYE, emissive: BUD, emissiveIntensity: 0.05, roughness: 0.12 });
    model.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const { name } = node.material as MeshStandardMaterial;
      if (name === "buds") node.material = buds;
      if (name === "eyes") node.material = eyes;
      node.castShadow = true;
      boundLoosely(node);
    });
    return {
      model,
      player: clipPlayer<StagClip>(model, animations),
      materials: [buds, eyes],
      light: (sap: number) => void (buds.emissiveIntensity = 0.3 + sap * 1.9),
    };
  }, [scene, animations]);
  useDisposables(materials);
  useEffect(() => () => player.release(), [player]);
  useFrame((_, delta) => {
    const since = struck();
    const clip = stagClip(since);
    player.play(clip, { once: clip === "bow", fade: clip === "watch" ? 0.7 : 0.45 });
    light(sapAt(since));
    player.update(delta);
  });
  return (
    <group position={[STAG.x, 0, STAG.z]} rotation-y={STAG.turn} scale={STAG.height / MODEL_HEIGHT}>
      <primitive object={model} />
    </group>
  );
}
