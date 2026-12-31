"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useMemo, useRef } from "react";
import { SpriteMaterial } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import type { SceneryProps } from "../types";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useFittedProp, useSoftDisc } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import { Candelabra } from "./Candelabra";
import { Curtain } from "./Curtain";
import { ARCHES, CANDELABRA, DAIS, DOOR, SIDE_ARCH } from "./layout";
import { MirrorFloor } from "./MirrorFloor";
import { WindPetals } from "./WindPetals";

/** She comes through the arch 0.87 s into her walk: the curtains are aside by then. */
const CURTAINS = { from: 0.15, seconds: 0.8 };
/** Without an intro to wait for (her model not in yet) they open by themselves after this long. */
const PATIENCE = 2.5;
const SIDES = [1, -1] as const;
const drawn = () => 0.82;

/** The Crimson Enchantress's stage: a midnight hall, its curtains swept aside for her and its marble mirroring her. */
export function CrimsonSanctuary({ intro, introSeconds }: SceneryProps) {
  const arches = useFittedProp("crimsonArches");
  const disc = useSoftDisc();
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const glow = useMemo(() => new SpriteMaterial({ map: disc, color: "#ff3a52", opacity: 0.34, ...HOT_GLOW }), [disc]);
  useDisposables(glow);

  return (
    <>
      <MirrorFloor />
      <mesh
        geometry={arches.geometry}
        material={arches.material}
        position={[0, -ARCHES.sunk, ARCHES.z]}
        scale={[ARCHES.wide, ARCHES.tall, ARCHES.wide]}
        castShadow
        receiveShadow
      />
      <sprite material={glow} position={[0, 1.1, -2.3]} scale={[2.6, 3, 1]} />
      <DoorCurtains key={intro} introSeconds={introSeconds} />
      {SIDES.map((side) => (
        <group key={side}>
          <group position={[side * SIDE_ARCH.x, 0, SIDE_ARCH.z]} rotation-y={-side * SIDE_ARCH.turn}>
            <Curtain {...SIDE_ARCH} side={side === 1 ? -1 : 1} openness={drawn} />
          </group>
          <group position={[side * CANDELABRA.x, 0, CANDELABRA.z]}>
            <Candelabra height={CANDELABRA.height} seed={side === 1 ? 1 : 2.6} turn={-side * 0.35} />
          </group>
        </group>
      ))}
      <WindPetals count={sparse ? 24 : 60} radius={DAIS.radius * 0.94} />
    </>
  );
}

/** The pair in the middle arch: closed as her intro starts, swept open as she comes. */
function DoorCurtains({ introSeconds }: { introSeconds: () => number | null }) {
  const waited = useRef(0);
  useFrame((_, delta) => void (waited.current += delta));
  const openness = useCallback(() => {
    const since = introSeconds() ?? waited.current - PATIENCE;
    const share = Math.min(1, Math.max(0, (since - CURTAINS.from) / CURTAINS.seconds));
    // Past the mark and back, as cloth swings.
    return share >= 1 ? 1 : 1 - (1 - share) ** 3 * Math.cos(share * 2.2);
  }, [introSeconds]);

  return SIDES.map((side) => (
    <group key={side} position={[side * DOOR.half, 0, DOOR.z]}>
      <Curtain
        width={DOOR.half + 0.02}
        spring={DOOR.spring}
        top={DOOR.top}
        side={side === 1 ? -1 : 1}
        openness={openness}
      />
    </group>
  ));
}
