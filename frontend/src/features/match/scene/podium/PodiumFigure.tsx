"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import type { Group } from "three";
import type { CharacterClip, CharacterDefinition, ClipLengths } from "@/features/characters";
import { HeadCrown } from "@/features/characters/accessories/HeadCrown";
import { Wings } from "@/features/characters/accessories/Wings";
import { BodyFlames } from "@/features/characters/akane/BodyFlames";
import { ClothFire } from "@/features/characters/akane/ClothFire";
import { BackBow } from "@/features/characters/archer/BackBow";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { jitter } from "@/features/characters/shared/hash";
import { JusticeSword } from "@/features/characters/themis/JusticeSword";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { FIGURE_HEIGHT } from "./layout";
import { cheer } from "./podiumMotion";

/** The champion waits for the camera to pull back before jumping. */
const CHEER_AFTER_SECONDS = 1.6;
/** How far the beaten hang forward, in radians. */
const SLUMP = 0.06;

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
  const pace = useRef(champion ? 1 : 0.65 + jitter(seat, 1) * 0.25);
  const wings = fallen ? character.fallenWings : character.wings;
  const crown = fallen ? character.fallenCrown : character.crown;

  const body = useRef<Group>(null);
  const reducedMotion = useReducedMotion();
  const actsVictory = useRef(false);
  const onClipLengths = useCallback((lengths: ClipLengths) => {
    actsVictory.current = lengths.victory !== undefined || lengths.showcase !== undefined;
  }, []);
  useFrame(({ clock }) => {
    if (!champion || !body.current) return;
    const still = reducedMotion || actsVictory.current;
    const { lift, stretch, turn } = cheer(still ? -1 : clock.elapsedTime - CHEER_AFTER_SECONDS);
    body.current.position.y = lift;
    body.current.rotation.y = turn;
    body.current.scale.set(2 - stretch, stretch, 2 - stretch);
  });

  return (
    <>
      <group ref={body} rotation-x={champion ? 0 : SLUMP}>
        <CharacterModel
          url={(fallen && character.fallenModel) || character.model}
          height={FIGURE_HEIGHT}
          clip={clip}
          speed={pace}
          onClipLengths={onClipLengths}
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
      </group>
      {/* Stuck in the ground: it stays put while he jumps. */}
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
    </>
  );
}
