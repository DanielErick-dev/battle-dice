"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Mesh } from "three";
import type { Element } from "@/game/domain/types";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useFittedProp } from "../core/props";
import { jitter } from "../shared/hash";
import { useDisposable } from "../shared/disposal";
import { elementMaterial } from "./elementMaterials";
import { helixAt, helixInto, helixPower } from "./helix";
import { createChain, thickness } from "./stream";
import { tubeGeometry, wrap } from "./tubeGeometry";

const NODES = 52;
const QUARTER = Math.PI / 2;
const RADIUS = { water: 0.13, fire: 0.2, wind: 0.17 } as const;
const STONES = 11;

/**
 * Water, fire, wind and torn-up stone climbing round him in one helix, until it bursts.
 * No light of its own: one mounted mid-match makes every material in sight compile again, a freeze of seconds.
 */
export function FourfoldHelix() {
  return (
    <>
      <Strand element="water" phase={0} />
      <Strand element="fire" phase={QUARTER} />
      <Strand element="wind" phase={QUARTER * 2} />
      <StoneStrand phase={QUARTER * 3} />
    </>
  );
}

function Strand({ element, phase }: { element: Exclude<Element, "earth">; phase: number }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useDisposable(useMemo(() => tubeGeometry(NODES), []));
  const material = useDisposable(useMemo(() => elementMaterial(element, RADIUS[element] * 0.6), [element]));
  const [chain] = useState(() => createChain(NODES));
  const age = useAge();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = age(clock.elapsedTime);
    const power = helixPower(t);
    mesh.current.visible = power > 0;
    if (power <= 0) return;
    helixInto(chain, phase, t);
    wrap(geometry, chain, (along) => RADIUS[element] * thickness(along) * (0.35 + 0.65 * power));
    uniform(material, "uTime").value = clock.elapsedTime + phase;
    uniform(material, "uBright").value = power;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}

function StoneStrand({ phase }: { phase: number }) {
  const boulder = useFittedProp("tenzaiBoulder");
  const stones = useRef<(Mesh | null)[]>([]);
  const age = useAge();
  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime);
    const power = helixPower(t);
    stones.current.forEach((stone, index) => {
      if (!stone) return;
      const [x, y, z] = helixAt(phase, index / (STONES - 1), t);
      stone.position.set(x, y, z);
      stone.rotation.set(t * 5 + index, index * 2 + t * 3, index);
      stone.scale.setScalar((0.13 + 0.2 * jitter(index, 5)) * power * (1 - (0.5 * index) / STONES));
    });
  });
  return Array.from({ length: STONES }, (_, index) => (
    <mesh
      key={index}
      ref={(stone) => {
        stones.current[index] = stone;
      }}
      geometry={boulder.geometry}
      material={boulder.material}
      scale={0}
      castShadow
    />
  ));
}
