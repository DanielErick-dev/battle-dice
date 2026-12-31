/** When each of Tenzai's movements lets its element go, and how his entrance strings the four together. */
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";
import type { Element } from "@/game/domain/types";
import { GATHER_SECONDS } from "./helix";

const FPS = 24;

/** Seconds into each bending's clip that his hands (or his foot) let the element go. */
export const RELEASE_SECONDS: Readonly<Record<Element, number>> = { earth: 1.58, water: 1.44, fire: 1.06, wind: 1.28 };

/** Seconds into his entrance each bending's own clip begins (FLOW in scripts/blender/tenzai.py). */
export const BEGINS: Readonly<Record<Element, number>> = {
  water: 0,
  earth: 37 / FPS,
  fire: 79 / FPS,
  wind: 111 / FPS,
};

/** Seconds into the earth's bending his foot comes down. */
export const STOMP = 0.52;
/** Both fists come down in the Convergence (CALLED in scripts/blender/tenzai.py). */
const CONVERGE_SECONDS = 36 / FPS;
/** How long an element lives on past its release: its flight, and its dying down. */
const LINGERS = 2.2;

/** Seconds into his entrance an element leaves him. */
export function releasedAt(element: Element): number {
  return BEGINS[element] + RELEASE_SECONDS[element];
}

/** The elements in play `seconds` into his entrance: in his hands, or still flying from them. */
export function bentAt(seconds: number): Element[] {
  return ELEMENTS.filter((element) => seconds >= BEGINS[element] && seconds < releasedAt(element) + LINGERS);
}

/** Seconds from the start of his movement to its burst: the Convergence's has to gather first, and ends on his fists. */
export function burstDelay(kind: string): number {
  if (kind === "convergence") return CONVERGE_SECONDS - GATHER_SECONDS;
  return RELEASE_SECONDS[kind as Element] ?? 0;
}
