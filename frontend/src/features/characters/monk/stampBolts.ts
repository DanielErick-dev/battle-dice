/** The bolts the Elder Monk's stamp calls down round him: where each lands, when, and how brightly it burns. */
import { noise } from "../shared/hash";

export const BOLTS = 7;
/** Seconds between one bolt and the next as they run round him, and how long each burns. */
const APART = 0.07;
const BURNS = 0.55;
/** How long before the stamp the ground starts to crawl with sparks, drawn in to his feet. */
const GATHERS = 1.5;
/** How far out they land and gather from, in shares of his height. */
const REACH = 0.62;

export interface Bolt {
  /** Where its foot is, in shares of his height. */
  x: number;
  z: number;
  /** 0 dark, 1 at its brightest. */
  bright: number;
  /** Falling from the sky, or still crawling in along the ground before the stamp. */
  falling: boolean;
}

/** Bolt `index`, `since` seconds after the stamp (negative before it). */
export function boltAt(index: number, since: number): Bolt {
  const angle = (index / BOLTS) * Math.PI * 2 + (noise(index + 3) - 0.5) * 0.5;
  const out = REACH * (0.8 + 0.4 * noise(index + 11));
  if (since < 0) {
    const gathered = Math.max(0, 1 + since / GATHERS);
    const left = out * (1.5 - gathered);
    return { x: Math.sin(angle) * left, z: Math.cos(angle) * left, bright: gathered * 0.5, falling: false };
  }
  const own = since - index * APART;
  const bright = own < 0 || own > BURNS ? 0 : (1 - own / BURNS) ** 0.7;
  return { x: Math.sin(angle) * out, z: Math.cos(angle) * out, bright, falling: true };
}

/** Everything is over by then. */
export const STORM_SECONDS = APART * BOLTS + BURNS;
