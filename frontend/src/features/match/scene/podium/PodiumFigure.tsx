"use client";

import { useRef } from "react";
import type { CharacterClip, CharacterDefinition } from "@/features/characters";
import { HeadCrown } from "@/features/characters/accessories/HeadCrown";
import { Wings } from "@/features/characters/accessories/Wings";
import { BodyFlames } from "@/features/characters/akane/BodyFlames";
import { ClothFire } from "@/features/characters/akane/ClothFire";
import { BackBow } from "@/features/characters/archer/BackBow";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { jitter } from "@/features/characters/shared/hash";
import { JusticeSword } from "@/features/characters/themis/JusticeSword";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { FIGURE_HEIGHT } from "./layout";

interface PodiumFigureProps {
  character: CharacterDefinition;
  /** Seraphiel ended the match fallen. */
  fallen: boolean;
  champion: boolean;
  /** Where in the finishing order they stand, from 0. */
  seat: number;
}

/** A character standing on the podium with what they always wear; the champion celebrates. */
export function PodiumFigure({ character, fallen, champion, seat }: PodiumFigureProps) {
  const clip = useRef<CharacterClip>(champion ? "victory" : "idle");
  const standing = useRef(false);
  // Standing figures breathing in step would look like copies.
  const pace = useRef(champion ? 1 : 0.85 + jitter(seat, 1) * 0.3);
  const wings = fallen ? character.fallenWings : character.wings;
  const crown = fallen ? character.fallenCrown : character.crown;

  return (
    <>
      <CharacterModel
        url={(fallen && character.fallenModel) || character.model}
        height={FIGURE_HEIGHT}
        clip={clip}
        speed={pace}
        fallen={fallen && !character.fallenModel}
      >
        {(figure) => (
          <>
            {wings && <Wings figure={figure} wings={wings} />}
            {crown && <HeadCrown figure={figure} crown={crown} />}
            {character.holdsSword && <JusticeSword figure={figure} />}
            {character.bow && <BackBow figure={figure} cast={null} seated={standing} />}
            {character.handFlame && <BodyFlames figure={figure} />}
            {character.handFlame && <ClothFire figure={figure} />}
          </>
        )}
      </CharacterModel>
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
    </>
  );
}
