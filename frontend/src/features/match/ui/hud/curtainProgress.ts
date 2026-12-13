/** The loading curtain's one bar: files and shader compiling folded into a single fill that never goes back. */

/** Share of the bar the files can fill by themselves. */
export const FILES_SHARE = 0.7;
/** The bar's ceiling while the curtain is down: only the lift shows 100%. */
export const PREPARING_SHARE = 0.95;
/** Seconds for the creep to cover ~63% of what is left: fast between batches, slow while files stream in. */
const IDLE_CREEP_SECONDS = 4;
const LOADING_CREEP_SECONDS = 20;

/** three's DefaultLoadingManager counters: they only grow, over the whole page's life. */
export interface LoaderCount {
  loaded: number;
  total: number;
}

export interface CurtainSample {
  files: LoaderCount;
  /** A file is in flight. */
  active: boolean;
  /** The scene is up and the curtain lifts. */
  ready: boolean;
}

/** Files done out of those requested since `base` (the loaded count when the curtain went up). */
export function fileFraction(files: LoaderCount, base: number): number {
  const requested = files.total - base;
  if (requested <= 0) return 0;
  return Math.min(1, Math.max(0, (files.loaded - base) / requested));
}

/** The bar `elapsedMs` after `previous`: never lower, below PREPARING_SHARE until ready, then full. */
export function advanceCurtain(previous: number, sample: CurtainSample, base: number, elapsedMs: number): number {
  if (sample.ready) return 1;
  const measured = FILES_SHARE * fileFraction(sample.files, base);
  // A later batch grows the total, so `measured` drops: the creep keeps the bar moving instead.
  const seconds = sample.active ? LOADING_CREEP_SECONDS : IDLE_CREEP_SECONDS;
  const creep = previous + (PREPARING_SHARE - previous) * (1 - Math.exp(-Math.max(0, elapsedMs) / 1000 / seconds));
  return Math.min(PREPARING_SHARE, Math.max(previous, measured, creep));
}
