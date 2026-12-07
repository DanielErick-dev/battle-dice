import type { Vector3 } from "three";

/** Where every figure stands right now, written by PlayerToken each frame so the scenery can react (crows take off). */
export const figurePositions = new Map<string, Vector3>();

/** 1 while the figure stands on the ground, 0 while it hovers, dashes or is gone: footprints only follow feet. */
export const figureFooting = new Map<string, number>();
