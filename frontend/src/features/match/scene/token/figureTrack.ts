import type { Object3D, Vector3 } from "three";

/** Where every figure stands right now, written by PlayerToken each frame so the scenery can react (crows take off). */
export const figurePositions = new Map<string, Vector3>();

/** 1 while the figure stands on the ground, 0 while it hovers, dashes or is gone: footprints only follow feet. */
export const figureFooting = new Map<string, number>();

/** The joints threads and beams tie to on each figure (her hand, a charmed one's heart), set while it's mounted. */
export const figureJoints = new Map<string, { hand: Object3D | null; heart: Object3D | null }>();
