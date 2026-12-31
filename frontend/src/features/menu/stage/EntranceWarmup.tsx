"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { WebGLRenderTarget, type Group } from "three";
import type { CharacterDefinition } from "@/features/characters";
import { useDisposable } from "@/features/characters/shared/disposal";
import { DustPuff } from "@/features/characters/tenzai/DustPuff";
import { elementMaterial } from "@/features/characters/tenzai/elementMaterials";
import { BendingBurst } from "@/features/characters/tenzai/ElementalVfx";
import { GroundMark } from "@/features/characters/tenzai/GroundMark";
import { compileWithHidden } from "@/features/shared/three/compileHidden";
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";

/** What goes off in the middle of an entrance, compiled as the stage opens and kept: the entrance never stops for it. */
export function EntranceWarmup({ character }: { character: CharacterDefinition }) {
  const root = useRef<Group>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    void compileWithHidden(gl, node, camera, scene);
    // Once more as the floor's mirror draws it: a render target has programs of its own.
    const mirror = new WebGLRenderTarget(1, 1);
    const target = gl.getRenderTarget();
    gl.setRenderTarget(mirror);
    void compileWithHidden(gl, node, camera, scene);
    gl.setRenderTarget(target);
    mirror.dispose();
  }, [gl, camera, scene]);
  return (
    <group ref={root} visible={false}>
      {character.introBending && (
        <>
          {ELEMENTS.map((element) => (
            <BendingBurst key={element} kind={element} />
          ))}
          <Stream element="water" />
          <Stream element="fire" />
          <Stream element="wind" />
        </>
      )}
      {character.introStrikeSeconds !== undefined && (
        <>
          <GroundMark kind="cracks" size={1} seconds={1} />
          <DustPuff count={1} radius={1} seconds={1} />
        </>
      )}
    </group>
  );
}

function Stream({ element }: { element: "water" | "fire" | "wind" }) {
  const material = useDisposable(useMemo(() => elementMaterial(element, 0.1), [element]));
  return (
    <mesh material={material}>
      <planeGeometry />
    </mesh>
  );
}
