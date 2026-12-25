"use client";

import { useContext, useMemo } from "react";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { LowDetailContext } from "@/features/match/scene/environment/shared/detail";
import { Instances, type Placed } from "@/features/match/scene/environment/shared/Instances";
import { useWind } from "@/features/match/scene/environment/shared/wind";
import { seededRandom } from "@/game/domain/core/random";

/** Blades in a sod, how far apart it spreads them and how tall they grow (metres, before the sod's own size). */
const BLADES = 16;
const SPREAD = 0.15;
const TALL = { least: 0.05, more: 0.1 };
const WIDTH = 0.009;
const ROOT = new Color("#20281a");
const TIPS = [new Color("#66793f"), new Color("#8a8650"), new Color("#4f6a38")];

/** One sod: short blades leaning every way, dark at the root. */
function sod(): BufferGeometry {
  const random = seededRandom(5);
  const positions: number[] = [];
  const colours: number[] = [];
  const normals: number[] = [];
  const tint = new Color();
  for (let blade = 0; blade < BLADES; blade++) {
    const [angle, reach, turn] = [random() * 6.283, Math.sqrt(random()) * SPREAD, random() * 6.283];
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const tall = TALL.least + random() * TALL.more;
    const [across, ahead] = [Math.cos(turn) * WIDTH, Math.sin(turn) * WIDTH];
    const lean = (0.2 + random() * 0.6) * tall;
    const [bendX, bendZ] = [Math.sin(turn) * lean, -Math.cos(turn) * lean];
    const tip = TIPS[Math.floor(random() * TIPS.length)]!;
    const at = (side: number, share: number) => {
      const bend = share * share;
      positions.push(x + side * across + bendX * bend, tall * share, z + side * ahead + bendZ * bend);
      tint.copy(ROOT).lerp(tip, share);
      colours.push(tint.r, tint.g, tint.b);
      // Lit as the ground it covers, so a thousand facings don't sparkle.
      normals.push(0, 1, 0);
    };
    const corners: [number, number][] = [
      [-1, 0],
      [1, 0],
      [-0.75, 0.55],
      [0.75, 0.55],
      [0, 1],
    ];
    for (const corner of [0, 1, 2, 1, 3, 2, 2, 3, 4]) at(...corners[corner]!);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  return geometry;
}

const blades = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide });

/** Short grass, thick enough to hide the ground it grows from. */
export function Turf({ sods }: { sods: readonly Placed[] }) {
  const geometry = useDisposable(useMemo(() => sod(), []));
  const material = useWind(blades, { sway: 0.03, height: TALL.least + TALL.more });
  const low = useContext(LowDetailContext);
  const shown = useMemo(() => (low ? sods.filter((_, index) => index % 2 === 0) : sods), [low, sods]);
  return <Instances name="relva" geometry={geometry} material={material} items={shown} />;
}
