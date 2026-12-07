"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { MeshBasicMaterial, type Mesh } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "@/features/characters/shared/softDisc";
import { worldNow } from "../environment/world/now";

/** How wide the soft shadow is under a figure, and how dark: more at night and under cloud, when the real shadow fades. */
const RADIUS = 0.55;
const DARKNESS = { base: 0.32, night: 0.18, rain: 0.15 };

/** A soft dark patch on the ground right under a figure, so it stands on the slab instead of floating over it. */
export function ContactShadow({ rise, shown }: { rise: RefObject<number>; shown: RefObject<number> }) {
  const disc = useSoftDisc();
  const material = useDisposable(
    useMemo(
      () =>
        new MeshBasicMaterial({
          map: disc,
          color: "#000000",
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
        }),
      [disc],
    ),
  );
  const mesh = useRef<Mesh>(null);
  useFrame(() => {
    const shadow = mesh.current;
    if (!shadow) return;
    // Lifted off the ground (levitating), it spreads out and fades.
    const lift = Math.min(1, rise.current ?? 0);
    shadow.scale.setScalar(1 + lift * 0.6);
    const dark = DARKNESS.base + (1 - worldNow.daylight) * DARKNESS.night + worldNow.rain * DARKNESS.rain;
    const presence = shown.current ?? 1;
    shadow.visible = presence > 0.01;
    (shadow.material as MeshBasicMaterial).opacity = dark * (1 - lift * 0.7) * presence;
  });
  return (
    <mesh
      ref={mesh}
      name="sombra de contato"
      rotation-x={-Math.PI / 2}
      position-y={0.012}
      renderOrder={-0.3}
      material={material}
    >
      <circleGeometry args={[RADIUS, 24]} />
    </mesh>
  );
}
