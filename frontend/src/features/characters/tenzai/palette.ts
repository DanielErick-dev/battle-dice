/** Tenzai's element colours and the easing his effects share. */
import type { Element } from "@/game/domain/types";
export { clamp01, easeOutCubic as easeOut } from "@/features/characters/shared/easing";

export const ELEMENT_COLOR: Readonly<Record<Element, string>> = {
  earth: "#b45309",
  water: "#38bdf8",
  fire: "#f97316",
  wind: "#a7f3d0",
};

export const CONVERGENCE = "#67e8f9";
