import { CatmullRomCurve3, Vector3 } from "three";
import { clamp01, easeOutBack, smoothstepBetween } from "@/features/characters/shared/easing";
import { noise } from "@/features/characters/shared/hash";
import { DOWN, UP } from "./layout";

/** How awake the ground stays once his arms are down. */
const RESTLESS = 0.22;
/** Crows burst off the tree one after another as his arms go up, and are back on it after a flight this long. */
const STARTLE = 0.07;
const FLIGHT_SECONDS = 8.5;

/** How far the dead have been called, 0 to 1: up with his arms, sinking to a murmur after them. `since` they began to rise. */
export function callAt(since: number | null): number {
  if (since === null) return 0;
  return smoothstepBetween(0, UP, since) * (1 - (1 - RESTLESS) * smoothstepBetween(DOWN, DOWN + 2.5, since));
}

/** A headstone pushed up out of the earth: how much of it still lies under, and how hard it shudders. */
export function heavedAt(since: number | null, index: number): { sunk: number; shudder: number } {
  const through = clamp01(((since ?? -1) - index * 0.13) / 0.8);
  return { sunk: 1 - easeOutBack(through), shudder: through > 0 && through < 1 ? 1 - through : 0 };
}

/** The way a crow flies: off its perch, twice round the moon, and back. */
export function flightOf(perch: Vector3, about: Vector3, index: number): CatmullRomCurve3 {
  const way = index % 2 ? -1 : 1;
  const start = Math.atan2(perch.y - about.y, perch.x - about.x);
  const round = Array.from({ length: 11 }, (_, step) => {
    const angle = start + way * ((step + 1) / 12) * Math.PI * 4;
    const out = 0.62 + 0.42 * noise(index * 13 + step);
    return new Vector3(
      about.x + Math.cos(angle) * out * 1.25,
      about.y + Math.sin(angle) * out * 0.62,
      perch.z + 0.25 + Math.sin(angle * 0.5 + index) * 0.3,
    );
  });
  return new CatmullRomCurve3([perch, ...round, perch.clone()]);
}

/** How far through its flight a crow is, null while it sits. */
export function flightAt(since: number | null, index: number): number | null {
  const through = ((since ?? -1) - UP * 0.6 - index * STARTLE) / FLIGHT_SECONDS;
  return through <= 0 || through >= 1 ? null : through;
}
