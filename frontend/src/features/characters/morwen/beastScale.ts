import type { BeastKind } from "@/game/domain/characters/morwen/types";

/** World scale of each model: the wolf's shoulder at a figure's chest, the frog half a head taller. */
export const BEAST_SCALE: Record<BeastKind, number> = { wolf: 0.75, spider: 0.95, frog: 1.15 };
export const CUB_SCALE = 0.5;
