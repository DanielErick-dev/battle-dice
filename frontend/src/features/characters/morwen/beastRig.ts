"use client";

import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { Color, Mesh, MeshStandardMaterial, type AnimationClip, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { clipPlayer, type ClipPlayer } from "../core/clipPlayer";
import { PROPS, type PropId } from "../core/props";

const MODELS: Record<BeastKind, PropId> = { wolf: "beastWolf", spider: "beastSpider", frog: "beastFrog" };

/** What each beast's clips are called (see scripts/blender/beasts). */
export type BeastClip =
  "idle" | "love" | "run" | "walk" | "haul" | "thrown" | "attack" | "howl" | "hang" | "spit" | "tongue" | "leap";

/** One beast's own copy of its model, played and tinted from its frame loop. */
export interface BeastRig extends ClipPlayer<BeastClip> {
  model: Object3D;
  /** The light in its eyes. */
  eyes(color: Color, delta: number): void;
  /** Lit from within by `amount` of `color`: something being born out of the dark. */
  glow(color: Color, amount: number): void;
}

/** Eyes are modelled white; full white burns out under the bloom. */
const EYE_WHITE = 0.5;

function buildRig(scene: Object3D, animations: readonly AnimationClip[]): BeastRig {
  const model = cloneSkinned(scene);
  const hides: MeshStandardMaterial[] = [];
  const eyes: MeshStandardMaterial[] = [];
  model.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const material = node.material.clone();
    node.material = material;
    if (material.name === "eyes") material.color.multiplyScalar(EYE_WHITE);
    (material.name === "eyes" ? eyes : hides).push(material);
    node.castShadow = true;
    boundLoosely(node);
  });
  const player = clipPlayer<BeastClip>(model, animations);
  const lit = new Color("#ffffff");
  return {
    model,
    play: player.play,
    eyes(color, delta) {
      lit.lerp(color, Math.min(1, delta * 5));
      for (const material of eyes) material.emissive.copy(lit);
    },
    glow(color, amount) {
      for (const material of hides) material.emissive.copy(color).multiplyScalar(amount);
    },
    update: player.update,
    release() {
      player.release();
      // Three uploads them again if the same beast mounts again.
      for (const material of [...hides, ...eyes]) material.dispose();
    },
  };
}

export function useBeastRig(kind: BeastKind): BeastRig {
  const { scene, animations } = useGLTF(PROPS[MODELS[kind]]);
  const rig = useMemo(() => buildRig(scene, animations), [scene, animations]);
  useEffect(() => () => rig.release(), [rig]);
  return rig;
}

export const EYES = {
  hungry: new Color("#ff1405").multiplyScalar(3.2),
  /** The she-frog's: the same red on eyes the size of a head. */
  brooding: new Color("#ff1405").multiplyScalar(0.35),
  loving: new Color("#ff4f9a").multiplyScalar(2.4),
  spider: new Color("#ff2408").multiplyScalar(2.6),
  frog: new Color("#c9d7a4").multiplyScalar(0.06),
};
