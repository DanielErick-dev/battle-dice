import { seededRandom } from "@/game/domain/core/random";

/** One spark, in CSS px from where its group is centred; seconds of delay before it sets off. */
export interface CastParticle {
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  delay: number;
  size: number;
}

export const CAST_PARTICLE_COUNT = 16;

/**
 * `burst`: sparks fanned all around a point (the card hitting its target).
 * `rise`: sparks spread over the card's `width` x `height` drifting upward (the card dissolving in place).
 */
export function castParticles(
  kind: "burst" | "rise",
  seed: number,
  box: { width: number; height: number } = { width: 0, height: 0 },
  count = CAST_PARTICLE_COUNT,
): CastParticle[] {
  const random = seededRandom(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  return Array.from({ length: count }, (_, index) => {
    if (kind === "burst") {
      // Evenly fanned with jitter, so no side of the burst is ever left bare.
      const angle = ((index + between(-0.4, 0.4)) / count) * Math.PI * 2;
      const distance = between(50, 120);
      return {
        startX: 0,
        startY: 0,
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        delay: between(0, 0.06),
        size: between(4, 9),
      };
    }
    return {
      startX: between(-0.5, 0.5) * box.width,
      startY: between(-0.5, 0.5) * box.height,
      dx: between(-25, 25),
      dy: -between(50, 140),
      delay: between(0, 0.25),
      size: between(3, 7),
    };
  });
}
