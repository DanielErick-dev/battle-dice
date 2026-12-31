"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type Group } from "three";
import type { Element } from "@/game/domain/types";
import { ElementCharm } from "./ElementCharms";
import { CONVERGENCE, ELEMENT_COLOR } from "./palette";

/** In the Convergence he sits: they circle him low there, clear of his face and his chest. */
const SEATED_HEIGHT = 0.28;

/** The elements he has bent since his last Convergence, circling his waist. */
export function ElementOrbit({ elements, bright = false }: { elements: readonly Element[]; bright?: boolean }) {
  const root = useRef<Group>(null);
  const out = bright ? 0.95 : 0.62;
  useFrame((_, delta) => {
    if (root.current) root.current.rotation.y += delta * (bright ? 2.4 : 1.2);
  });
  return (
    <group ref={root} position-y={bright ? SEATED_HEIGHT : 0.95}>
      {elements.map((element, index) => {
        const angle = (index / Math.max(1, elements.length)) * Math.PI * 2;
        return (
          <group key={element} position={[Math.cos(angle) * out, Math.sin(angle * 2) * 0.08, Math.sin(angle) * out]}>
            <ElementCharm element={element} size={0.24} bright={bright} />
          </group>
        );
      })}
    </group>
  );
}

/** The Convergence: all four elements whirling fast round him, with a few sparks. */
export function ConvergenceAura() {
  return (
    <group>
      <ElementOrbit elements={["earth", "water", "fire", "wind"]} bright />
      <Sparkles count={14} scale={[1.4, 2.2, 1.4]} position-y={1} size={3} speed={1.2} color={CONVERGENCE} />
    </group>
  );
}

/** Hands smouldering: his die is enchanted for this roll. */
export function CombustionHands() {
  return <Sparkles count={16} scale={[0.9, 0.5, 0.9]} position-y={1} size={5} speed={1.2} color={ELEMENT_COLOR.fire} />;
}

/** His hidden breeze, only for his own eyes: a faint gust curling at his feet. */
export function BreezeCoil() {
  return (
    <Sparkles count={14} scale={[1.2, 0.3, 1.2]} position-y={0.15} size={3} speed={2.4} color={ELEMENT_COLOR.wind} />
  );
}
