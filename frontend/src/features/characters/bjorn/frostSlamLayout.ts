import { Vector3 } from "three";
import { seededRandom } from "@/game/domain/core/random";

/** Ice dust thrown up by the blow (shares of his height). */
export const DUST = 70;
/** Lumps of broken ice knocked flying by the blow: how many and how big. */
const CHUNKS = 16;
const CHUNK_SIZE = [0.018, 0.04] as const;

/** How fast each mote of ice dust leaves the blow. */
export function dustVelocities(): Vector3[] {
  const random = seededRandom(29);
  return Array.from({ length: DUST }, () => {
    const angle = random() * Math.PI * 2;
    const out = 0.25 + random() * 0.55;
    return new Vector3(Math.cos(angle) * out, 0.5 + random() * 0.9, Math.sin(angle) * out);
  });
}

interface Chunk {
  velocity: Vector3;
  size: number;
  spin: Vector3;
}

/** How each lump of ice is knocked flying: its speed, size and tumble. */
export function chunkLayout(): Chunk[] {
  const random = seededRandom(41);
  return Array.from({ length: CHUNKS }, () => {
    const angle = random() * Math.PI * 2;
    // Short of the stage's edge, or a piece comes to rest on thin air.
    const out = 0.2 + random() * 0.35;
    return {
      velocity: new Vector3(Math.cos(angle) * out, 0.9 + random() * 0.8, Math.sin(angle) * out),
      size: CHUNK_SIZE[0] + random() * (CHUNK_SIZE[1] - CHUNK_SIZE[0]),
      spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(18),
    };
  });
}

/** Height after `t` seconds of something thrown up at `speed` under `gravity`, resting on the floor once down. */
export function arcHeight(speed: number, t: number, gravity: number): number {
  return Math.max(0, speed * t - (gravity / 2) * t * t);
}
