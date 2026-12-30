/** The ground beside the road, for creatures that stand and walk off it (Morwen's beasts). */
export interface Footing {
  /** The ground's height there; null over water. Undefined on a map that is flat and dry all over. */
  height: (x: number, z: number) => number | null | undefined;
  /** Where on the road to cross instead when a straight way there would run over water. */
  crossing: (x: number, z: number) => readonly [number, number] | null;
}

export const DRY: Footing = { height: () => undefined, crossing: () => null };
