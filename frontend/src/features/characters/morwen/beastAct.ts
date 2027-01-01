import type { Vector3 } from "three";

/** What a beast is doing right now; a new id starts it over. */
export interface BeastAct {
  id: number;
  act:
    | "arrive"
    | "attack"
    | "recoil"
    | "punched"
    | "pull"
    | "love"
    | "howl"
    | "tongue"
    | "spit"
    | "ignite"
    | "flee"
    | "douse"
    | "ash"
    | "leave";
  playerId?: string;
}

/** Where every figure stands right now, by player id. */
export type Figures = ReadonlyMap<string, Vector3>;

export type Spot = readonly [number, number, number];

/** `id`'s live place, or their tile while the figure isn't up. */
export function placeOf(out: Vector3, figures: Figures, id: string, fallback: Spot): Vector3 {
  const live = figures.get(id);
  return live ? out.copy(live) : out.set(...fallback);
}
