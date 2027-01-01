import type { Vector3 } from "three";

/** Between the wolf's teeth, by player id: where, and how firmly (0 to 1). Written by the wolf, read by the figure. */
export const jawHolds = new Map<string, { at: Vector3; grip: number }>();

/** Where the wolf that was just struck is, by the id of whoever's Susanoo struck it: the fist follows it. */
export const punchedAt = new Map<string, Vector3>();
