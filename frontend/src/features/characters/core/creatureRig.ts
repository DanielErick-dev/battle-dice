"use client";

import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { Color, Mesh, MeshStandardMaterial, type AnimationClip, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { clipPlayer, type ClipPlayer } from "./clipPlayer";
import { PROPS, type PropId } from "./props";

/** One creature's own copy of its model (made by scripts/blender/beasts), played and tinted from its frame loop. */
export interface CreatureRig<Clip extends string> extends ClipPlayer<Clip> {
  model: Object3D;
  /** The light in its eyes. */
  eyes(color: Color, delta: number): void;
  /** Lit from within by `amount` of `color`: something being born out of the dark. */
  glow(color: Color, amount: number): void;
}

/** The glow runs along its edges: all over, it would flatten the model into one colour. */
function edgeGlow(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
    float facing = abs(dot(normal, normalize(vViewPosition)));
    totalEmissiveRadiance *= mix(0.1, 1.7, pow(1.0 - facing, 2.2));`,
  );
}

/** Eyes are modelled white; full white burns out under the bloom. */
const EYE_WHITE = 0.5;

function buildRig<Clip extends string>(
  scene: Object3D,
  animations: readonly AnimationClip[],
  tint: Color | null,
): CreatureRig<Clip> {
  const model = cloneSkinned(scene);
  const hides: MeshStandardMaterial[] = [];
  const eyes: MeshStandardMaterial[] = [];
  model.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const material = node.material.clone();
    node.material = material;
    const isEyes = material.name === "eyes";
    if (isEyes) material.color.multiplyScalar(EYE_WHITE);
    else if (tint) material.color.multiply(tint);
    if (!isEyes) material.onBeforeCompile = edgeGlow;
    (isEyes ? eyes : hides).push(material);
    node.castShadow = true;
    boundLoosely(node);
  });
  const player = clipPlayer<Clip>(model, animations);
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
      // Three uploads them again if the same creature mounts again.
      for (const material of [...hides, ...eyes]) material.dispose();
    },
  };
}

/** `tint` multiplies its hide's colour; keep the same Color between renders. */
export function useCreatureRig<Clip extends string>(prop: PropId, tint: Color | null = null): CreatureRig<Clip> {
  const { scene, animations } = useGLTF(PROPS[prop]);
  const rig = useMemo(() => buildRig<Clip>(scene, animations, tint), [scene, animations, tint]);
  useEffect(() => () => rig.release(), [rig]);
  return rig;
}
