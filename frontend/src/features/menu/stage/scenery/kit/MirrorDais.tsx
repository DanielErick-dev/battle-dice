"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useMemo, type ComponentRef, type ReactNode } from "react";
import { CircleGeometry, CylinderGeometry, MeshStandardMaterial, type Material, type Texture } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useDisposables } from "@/features/characters/shared/disposal";

/** A round dais in stage units: its top (on y = 0), the wider step under it, and how tall each is. */
export interface Dais {
  radius: number;
  lower: number;
  step: number;
}

/** The mirror keeps its pictures when it goes (drei never frees them): they go with it here. */
function freeMirror(mirror: ComponentRef<typeof MeshReflectorMaterial> | null) {
  if (!mirror) return;
  const { tDiffuse, tDiffuseBlur } = mirror as unknown as Record<"tDiffuse" | "tDiffuseBlur", Texture | null>;
  return () => [tDiffuse, tDiffuseBlur].forEach((picture) => picture?.renderTarget?.dispose());
}

/** Two steps of polished marble with an inlay set in the top; it mirrors the figure unless effects are low. */
export function MirrorDais({
  dais: { radius, lower, step },
  marble,
  inlay,
  shine = 42,
  soft = 0.5,
  trim = "#c98f3c",
  children,
}: {
  dais: Dais;
  marble: Texture;
  /** Drawn over the top on a disc whose uv spans it. */
  inlay: Material;
  /** How strongly it mirrors. */
  shine?: number;
  /** How blurred the mirrored things are. */
  soft?: number;
  /** The metal band under its edge. */
  trim?: string;
  /** More of the same stone, given its material. */
  children?: (stone: Material) => ReactNode;
}) {
  const mirrors = usePreference(preferences.effectsQuality) === "high";
  const geometries = useMemo(
    () => ({
      top: new CircleGeometry(radius, 96),
      inlay: new CircleGeometry(radius * 0.97, 96).rotateX(-Math.PI / 2),
      rim: new CylinderGeometry(radius, radius, step, 96, 1, true),
      trim: new CylinderGeometry(radius + 0.004, radius + 0.004, 0.014, 96, 1, true),
      step: new CylinderGeometry(lower, lower, step, 96),
    }),
    [radius, lower, step],
  );
  useDisposables(geometries);
  const materials = useMemo(
    () => ({
      stone: new MeshStandardMaterial({ map: marble, roughness: 0.28, metalness: 0.2 }),
      band: new MeshStandardMaterial({ color: trim, roughness: 0.3, metalness: 0.75 }),
    }),
    [marble, trim],
  );
  useDisposables(materials);

  return (
    <>
      {/* Laid flat by the mesh: the reflector takes the geometry's +Z for its normal. */}
      <mesh geometry={geometries.top} rotation-x={-Math.PI / 2} receiveShadow>
        {mirrors ? (
          <MeshReflectorMaterial
            ref={freeMirror}
            map={marble}
            resolution={512}
            blur={[160, 60]}
            mixBlur={soft}
            mixStrength={shine}
            mirror={0.5}
            roughness={0.35}
            metalness={0.3}
          />
        ) : (
          <primitive object={materials.stone} attach="material" />
        )}
      </mesh>
      <mesh geometry={geometries.inlay} material={inlay} position-y={0.003} />
      <mesh geometry={geometries.rim} material={materials.stone} position-y={-step / 2} />
      <mesh geometry={geometries.trim} material={materials.band} position-y={-0.012} />
      <mesh geometry={geometries.step} material={materials.stone} position-y={-step * 1.5} />
      {children?.(materials.stone)}
    </>
  );
}
