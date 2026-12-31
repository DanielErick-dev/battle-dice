"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, SpriteMaterial, type Sprite } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { wave } from "../kit/motion";
import { THUNDERHEAD } from "../kit/painting";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { CLOUDS } from "./layout";
import { flashAt, thrownBack, windAt } from "./storm";

const DARK = new Color("#7484a8");
const LIT = new Color("#fff0b8").multiplyScalar(1.5);
/** Clouds flash in this many groups, so a whole bank lights up together. */
const GROUPS = 5;

/** Thunderheads banked round the dais, lightning going off inside them, thrown back when the bolt falls. */
export function StormClouds({ count, struck }: { count: number; struck: Struck }) {
  const map = useCanvasTexture(THUNDERHEAD);
  const materials = useMemo(
    () =>
      Array.from({ length: GROUPS }, () => new SpriteMaterial({ map, color: DARK, opacity: 0.95, depthWrite: false })),
    [map],
  );
  useDisposables(materials);
  const clouds = useMemo(() => {
    const random = seededRandom(12);
    return Array.from({ length: count }, (_, index) => {
      // Behind and beside him only: in front they'd cut across the dais.
      const angle = Math.PI * (0.96 + (index / count) * 1.08) + random() * 0.15;
      return {
        angle,
        out: CLOUDS.near + random() * (CLOUDS.far - CLOUDS.near),
        y: CLOUDS.low + random() * (CLOUDS.high - CLOUDS.low),
        size: 0.75 + random() * 0.55,
        phase: random() * 9,
        turn: (random() - 0.5) * 0.6,
      };
    });
  }, [count]);
  const [sprites, bind] = useRefList<Sprite>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    const [wind, back] = [windAt(since), thrownBack(since)];
    materials.forEach((material, group) => {
      const burst = since === null ? 0 : Math.exp(-since * 3.5);
      material.color.lerpColors(DARK, LIT, Math.min(1, flashAt(t, group * 2.3) * (0.35 + 0.65 * wind) + burst));
    });
    clouds.forEach((cloud, index) => {
      const sprite = sprites.current[index];
      if (!sprite) return;
      const angle = cloud.angle + wave(t, 0.05 + 0.05 * wind, 0.6, cloud.phase);
      const out = cloud.out + back;
      sprite.position.set(Math.cos(angle) * out, cloud.y + wave(t, 0.025, 0.5, cloud.phase), Math.sin(angle) * out);
      const size = cloud.size * (1 + wave(t, 0.05, 0.35, cloud.phase));
      sprite.scale.set(size * 1.5, size, 1);
    });
  });

  return clouds.map((cloud, index) => (
    <sprite key={index} ref={bind(index)} material={materials[index % GROUPS]} rotation-z={cloud.turn} />
  ));
}
