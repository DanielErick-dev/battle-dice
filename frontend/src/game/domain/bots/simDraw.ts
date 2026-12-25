import type { AbilityId } from "../abilities/ability";

/** Every playable kit, for the bot simulations. */
export const ABILITIES: readonly AbilityId[] = [
  "crimsonBall",
  "theVoid",
  "fourElements",
  "fireZone",
  "seraphielBlessing",
  "abyssalDominion",
  "untamed",
  "silentVerdict",
  "timeWarp",
  "empPulse",
  "levitation",
  "grandInversion",
  "dormantFury",
  "arrowRain",
  "cardGamble",
  "resurrection",
  "poisonedContract",
  "faceTheft",
  "fairyBloom",
  "ocularAwakening",
  "weeding",
];

/** `count` different abilities for this match, drawn from a tiny seeded generator (mulberry32). */
export function drawAbilities(match: number, count: number): AbilityId[] {
  let seed = 0x9e3779b9 ^ match;
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pool = [...ABILITIES];
  return Array.from({ length: count }, () => pool.splice(Math.floor(next() * pool.length), 1)[0]!);
}
