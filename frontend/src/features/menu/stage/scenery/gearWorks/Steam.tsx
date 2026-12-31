"use client";

import { useFrame } from "@react-three/fiber";
import type { Mesh, MeshBasicMaterial } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { seededRandom } from "@/game/domain/core/random";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { puffAt } from "./clockwork";
import { STEAM_PUFF } from "./painting";

/** Where the works let their steam off, and which way it leans. */
const VALVES = [
  { x: -0.98, y: 0.06, z: -0.62, lean: -0.16 },
  { x: 0.98, y: 0.06, z: -0.62, lean: 0.16 },
] as const;
const PUFFS = 10;
/** Beats between one breath of a valve and the next; the two take turns. */
const EVERY = 4;
const SPREAD = 0.1;

const random = seededRandom(41);
const CLOUDS = VALVES.flatMap((valve, side) =>
  Array.from({ length: PUFFS }, (_, index) => ({
    ...valve,
    offset: side * (EVERY / 2) + index * SPREAD,
    sway: (random() - 0.5) * 0.16,
    broad: 0.75 + random() * 0.5,
    turn: random() * Math.PI,
  })),
);

/** Steam from the two valves behind him, one breath every few beats, in turn. */
export function Steam({ struck }: { struck: Struck }) {
  const shreds = useCanvasTexture(STEAM_PUFF);
  const [puffs, bindPuff] = useRefList<Mesh>();
  useFrame(({ camera }) => {
    const since = struck();
    CLOUDS.forEach(({ x, y, z, lean, offset, sway, broad, turn }, index) => {
      const puff = puffs.current[index];
      if (!puff) return;
      const life = puffAt(since, EVERY, offset) ?? 1;
      // Fast out of the valve, then slowing as it spreads.
      const gone = 1 - (1 - life) ** 2.4;
      puff.position.set(x + (lean + sway) * gone, y + gone * 0.85, z);
      puff.quaternion.copy(camera.quaternion);
      puff.rotateZ(turn + life);
      puff.scale.setScalar((0.08 + gone * 0.5) * broad);
      (puff.material as MeshBasicMaterial).opacity = 0.34 * Math.min(1, life * 12) * (1 - life) ** 1.5;
    });
  });
  return CLOUDS.map((_, index) => (
    <mesh key={index} ref={bindPuff(index)}>
      <planeGeometry />
      <meshBasicMaterial map={shreds} color="#e9d8c4" transparent opacity={0} depthWrite={false} />
    </mesh>
  ));
}
