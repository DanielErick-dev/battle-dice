import { seededRandom } from "@/game/domain/core/random";

/** His dais, in stage units (he stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.45, lower: 1.68, step: 0.09 };

/** The size of a contract's sheet, and how high the tallest hangs. */
export const CONTRACT = { wide: 0.46, long: 1.42, top: 2.12 };

/** Lines of writing on a full sheet. */
export const LINES = 24;

/** A contract hanging behind him: where its rod is, which way it faces, how long it is, and when it's written (0 to 1). */
export interface Contract {
  x: number;
  y: number;
  z: number;
  facing: number;
  long: number;
  turn: number;
}

/** The contracts in an arc behind him, the middle one highest, written from his writing hand's side across. */
export const CONTRACTS: readonly Contract[] = [-0.92, -0.47, 0, 0.47, 0.92].map((angle, index, all) => {
  const from = Math.abs(index - 2);
  return {
    x: Math.sin(angle) * 1.24,
    y: CONTRACT.top - from * 0.2,
    z: -Math.cos(angle) * 1.24,
    facing: -angle,
    long: CONTRACT.long - from * 0.16,
    turn: index / all.length,
  };
});

/** A candle on the rim: where, how tall and thick. */
export interface Candle {
  x: number;
  z: number;
  tall: number;
  thick: number;
}

/** Candles in clumps round the rim, clear of the front where they'd stand before his feet. */
export function candles(count: number): Candle[] {
  const random = seededRandom(52);
  const clumps = [-0.32, 0.12, Math.PI - 0.12, Math.PI + 0.32, 0.62, Math.PI - 0.62];
  return Array.from({ length: count }, (_, index) => {
    const lesser = Math.floor(index / clumps.length);
    const angle = (clumps[index % clumps.length] ?? 0) + (random() - 0.5) * 0.3;
    const out = 1.17 + random() * 0.18;
    return {
      x: Math.cos(angle) * out,
      z: Math.sin(angle) * out,
      tall: Math.max(0.06, 0.3 - lesser * 0.055 + random() * 0.07),
      thick: 0.03 + random() * 0.014,
    };
  });
}

/** Skulls that keep the candles company, clear of the front. */
export const SKULLS = [
  { x: -0.94, z: 0.44, height: 0.17, turn: 0.75, tilt: 0.06 },
  { x: 0.92, z: 0.48, height: 0.16, turn: -0.8, tilt: -0.08 },
  { x: -1.02, z: -0.02, height: 0.15, turn: 1.1, tilt: -0.1 },
  { x: 1.03, z: 0.02, height: 0.17, turn: -1.1, tilt: 0.05 },
];
