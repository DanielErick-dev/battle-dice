"use client";

import { useMemo } from "react";
import { BufferAttribute, DoubleSide, MeshStandardMaterial, PlaneGeometry } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Scattered } from "../kit/Scattered";
import { paintFrond } from "./textures";

const FERNS = [
  { x: -1.02, z: -0.06, size: 1 },
  { x: -0.4, z: -1.0, size: 0.95 },
  { x: 0.18, z: -1.02, size: 1.1 },
  { x: 1.04, z: -0.12, size: 0.9 },
  { x: -1.1, z: -0.34, size: 0.75 },
  { x: 1.02, z: -0.62, size: 1 },
];

const FRONDS = 7;

/** Ferns round the rim, their fronds arched and stirring. */
export function Ferns() {
  const texture = useCanvasTexture({ size: 128, height: 384, draw: paintFrond, seed: 61 });
  const geometry = useMemo(() => {
    const result = new PlaneGeometry(0.1, 0.34, 1, 8);
    result.translate(0, 0.17, 0);
    // Arched: the frond curls over further the farther out it reaches.
    const position = result.getAttribute("position") as BufferAttribute;
    for (let index = 0; index < position.count; index++) {
      const along = position.getY(index) / 0.34;
      position.setZ(index, along * along * 0.12);
    }
    result.computeVertexNormals();
    return result;
  }, []);
  useDisposables(geometry);
  const green = useMemo(
    () => new MeshStandardMaterial({ map: texture, alphaTest: 0.4, side: DoubleSide, roughness: 0.9 }),
    [texture],
  );
  useDisposables(green);
  const fronds = useMemo(() => {
    const random = seededRandom(59);
    return FERNS.flatMap(({ x, z, size }, fern) =>
      Array.from({ length: FRONDS }, (_, index) => ({
        x,
        z,
        turn: (index / FRONDS) * Math.PI * 2 + random() * 0.5,
        tilt: 0.45 + random() * 0.5,
        size: size * (0.75 + random() * 0.4),
        sway: 0.04,
        phase: fern * 1.7,
      })),
    );
  }, []);
  return <Scattered geometry={geometry} material={green} things={fronds} />;
}
