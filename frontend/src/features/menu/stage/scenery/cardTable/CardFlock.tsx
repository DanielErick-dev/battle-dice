"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial, PlaneGeometry, type Group, type Texture } from "three";
import { clamp01 } from "@/features/characters/shared/easing";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { cardBirdAt } from "./show";

const CARD = { width: 0.15, length: 0.21 };

/** Cards that fly like birds, folding down the middle to beat their wings; `faces` ends with the deck's back. */
export function CardFlock({ faces, count, struck }: { faces: Texture[]; count: number; struck: Struck }) {
  const parts = useMemo(() => {
    // Each wing hinges on x = 0 and lies flat, its picture up.
    const wing = (side: 0 | 1) => {
      const half = new PlaneGeometry(CARD.width / 2, CARD.length);
      const uv = half.getAttribute("uv");
      for (let index = 0; index < uv.count; index++) uv.setX(index, (uv.getX(index) + side) / 2);
      return half.translate(((side ? 1 : -1) * CARD.width) / 4, 0, 0).rotateX(-Math.PI / 2);
    };
    return {
      wings: [wing(0), wing(1)],
      cards: faces.map(
        (map) =>
          new MeshStandardMaterial({
            map,
            roughness: 0.5,
            side: DoubleSide,
            emissive: "#ffffff",
            emissiveMap: map,
            emissiveIntensity: 0.18,
          }),
      ),
    };
  }, [faces]);
  useDisposables(parts);
  const [birds, bind] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    birds.current.forEach((bird, index) => {
      if (!bird) return;
      bird.visible = since !== null;
      if (since === null) return;
      const [x, y, z] = cardBirdAt(index, t, since);
      const [nextX, nextY, nextZ] = cardBirdAt(index, t + 0.05, since + 0.05);
      const [dx, dy, dz] = [nextX - x, nextY - y, nextZ - z];
      bird.position.set(x, y, z);
      // Tipped towards the house, so its face can be read.
      bird.rotation.set(0.75 - Math.atan2(dy, Math.hypot(dx, dz)) * 0.6, Math.atan2(dx, dz) * 0.35, -dx * 6, "YXZ");
      bird.scale.setScalar(clamp01((since - index * 0.05) * 4));
      const gliding = Math.max(0, Math.sin(t * 0.8 + index * 2.3)) ** 0.5;
      const beat = 0.25 + Math.sin(t * 11 + index * 1.9) * 0.75 * (1 - 0.8 * gliding);
      bird.children.forEach((wing, side) => wing.rotation.set(0, 0, side ? beat : -beat));
    });
  });

  return Array.from({ length: count }, (_, index) => (
    <group key={index} ref={bind(index)} visible={false}>
      {parts.wings.map((wing, side) => (
        <mesh key={side} geometry={wing} material={parts.cards[index % parts.cards.length]} />
      ))}
    </group>
  ));
}
