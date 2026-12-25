"use client";

import { useRef } from "react";
import type { Object3D } from "three";
import type { CharacterDefinition } from "..";
import { BodyFlames } from "../akane/BodyFlames";
import { ClothFire } from "../akane/ClothFire";
import { BackBow } from "../archer/BackBow";
import { JusticeSword } from "../themis/JusticeSword";
import { HeadCrown } from "./HeadCrown";
import { Wings } from "./Wings";

interface OutfitProps {
  figure: Object3D;
  character: CharacterDefinition;
  /** Seraphiel's other form. */
  fallen?: boolean;
}

/** What a character always wears, on a figure simply standing there (the podium, the camp). */
export function Outfit({ figure, character, fallen = false }: OutfitProps) {
  const standing = useRef(false);
  const wings = fallen ? character.fallenWings : character.wings;
  const crown = fallen ? character.fallenCrown : character.crown;
  return (
    <>
      {wings && <Wings figure={figure} wings={wings} />}
      {crown && <HeadCrown figure={figure} crown={crown} />}
      {character.holdsSword && <JusticeSword figure={figure} />}
      {character.bow && <BackBow figure={figure} cast={null} seated={standing} />}
      {character.handFlame && <BodyFlames figure={figure} />}
      {character.handFlame && <ClothFire figure={figure} />}
    </>
  );
}
