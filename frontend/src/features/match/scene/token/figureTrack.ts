import type { Object3D, Vector3 } from "three";
import type { Lips } from "@/features/characters/enchantress/anchors";
import type { Mount } from "@/features/characters/necromancer/Colossus";

/** Where every figure stands right now, written by PlayerToken each frame so the scenery can react (crows take off). */
export const figurePositions = new Map<string, Vector3>();

/** 1 while the figure stands on the ground, 0 while it spins, dashes or is gone: footprints only follow feet. */
export const figureFooting = new Map<string, number>();

/** The joints threads and beams tie to on each figure (her hand and lips, a charmed one's heart), set while it's mounted. */
export const figureJoints = new Map<string, { hand: Object3D | null; heart: Object3D | null; lips: Lips | null }>();

/** Who sits up on a creature, and where, written by it each frame: their figure is drawn there, not on the ground. */
export const figureMounts = new Map<string, Mount>();
