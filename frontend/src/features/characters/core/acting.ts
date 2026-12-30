import type { CharacterClip, CharacterDefinition, ClipLengths } from "..";

/** The clip a figure is acting out and how long it has been at it, for whatever it holds meanwhile. */
export interface Acting {
  clip: CharacterClip;
  seconds: number;
}

/** What is out in a figure's hands while it acts something out, the same in the match and in the animation viewer. */
export interface HandsFull {
  blades: boolean;
  /** The Alchemist's vial, until it's thrown. */
  vial: boolean;
  /** The Fairy's wand, or Morwen's staff. */
  wand: boolean;
}

const EMPTY: HandsFull = { blades: false, vial: false, wand: false };

export function handsFull(
  character: Pick<CharacterDefinition, "castPropSeconds" | "castImpactSeconds" | "signatureProp"> | null,
  acting: Acting | null,
  lengths: ClipLengths,
): HandsFull {
  if (!acting) return EMPTY;
  const { clip, seconds } = acting;
  if (clip === "signature") {
    const held = character?.signatureProp;
    return { ...EMPTY, vial: held !== undefined && seconds >= held.from && seconds < held.to };
  }
  if (clip !== "cast") return EMPTY;
  const length = lengths.cast ?? 0;
  return {
    blades: seconds < length,
    vial: seconds >= (character?.castPropSeconds ?? 0) && seconds < (character?.castImpactSeconds ?? length),
    // Through the last pose too, held a moment.
    wand: true,
  };
}
