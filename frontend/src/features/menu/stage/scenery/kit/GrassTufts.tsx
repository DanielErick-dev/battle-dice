"use client";

import { useMemo } from "react";
import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { grassTuft, scatterAround } from "./geometry";
import { Scattered } from "./Scattered";

/** Tufts of grass about the figure's feet, stirring in the air. */
export function GrassTufts({
  count = 18,
  root = "#1f3310",
  tip = "#8fbf3a",
  inner = 0.32,
  outer = 0.92,
  clear,
}: {
  count?: number;
  root?: string;
  tip?: string;
  /** From how far out to how far they grow. */
  inner?: number;
  outer?: number;
  /** A round spot kept bare; must be constant. */
  clear?: { x: number; z: number; radius: number };
}) {
  const { variants, tufts } = useMemo(() => {
    const random = seededRandom(67);
    const variants = [0, 1, 2].map(() => grassTuft(random, 9, 0.13, new Color(root), new Color(tip)));
    const all = scatterAround(random, count, inner, outer)
      .filter(([x, z]) => !clear || Math.hypot(x - clear.x, z - clear.z) > clear.radius)
      .map(([x, z], index) => ({
        x,
        z,
        variant: index % variants.length,
        size: 0.7 + random() * 0.7,
        turn: random() * Math.PI * 2,
        phase: random() * Math.PI * 2,
        sway: 0.06,
      }));
    return { variants, tufts: variants.map((_, kind) => all.filter(({ variant }) => variant === kind)) };
  }, [count, root, tip, inner, outer, clear]);
  const blades = useMemo(() => new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.9 }), []);
  useDisposables(variants);
  useDisposables(blades);

  return variants.map((tuft, index) => (
    <Scattered key={index} geometry={tuft} material={blades} things={tufts[index] ?? []} />
  ));
}
