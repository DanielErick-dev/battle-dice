"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import type { Group } from "three";
import type { CharacterClip, CharacterDefinition, ClipLengths } from "@/features/characters";
import { Outfit } from "@/features/characters/accessories/Outfit";
import type { LookStyle } from "@/features/characters/looks";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { jitter } from "@/features/characters/shared/hash";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { shownSeconds } from "@/features/characters/core/clipPlayback";
import { FIGURE_HEIGHT } from "./layout";
import { cheer } from "./podiumMotion";

/** The champion waits for the camera to pull back before jumping. */
const CHEER_AFTER_SECONDS = 1.6;
/** How far the beaten without a clip of their own hang forward, in radians. */
const SLUMP = 0.06;

interface PodiumFigureProps {
  character: CharacterDefinition;
  /** Seraphiel ended the match fallen. */
  fallen: boolean;
  look: LookStyle | null;
  champion: boolean;
  /** Where in the finishing order they stand, from 0. */
  seat: number;
}

/** A character standing on the podium with what they always wear; the champion celebrates. */
export function PodiumFigure({ character, fallen, look, champion, seat }: PodiumFigureProps) {
  const clip = useRef<CharacterClip>(champion ? "victory" : "defeat");
  // Standing figures breathing in step would look like copies.
  const pace = useRef(seat === 0 ? 1 : 0.85 + jitter(seat, 1) * 0.25);

  const body = useRef<Group>(null);
  const reducedMotion = useReducedMotion();
  const actsVictory = useRef(false);
  /** Seconds the jump takes, and the scene's time it started at. */
  const jump = useRef({ seconds: 0, since: null as number | null });
  const onClipLengths = useCallback(
    (lengths: ClipLengths) => {
      actsVictory.current = lengths.victory !== undefined || lengths.showcase !== undefined;
      jump.current.seconds = lengths.victory === undefined ? 0 : shownSeconds("victory", lengths.victory);
      if (body.current && !champion && lengths.defeat === undefined) body.current.rotation.x = SLUMP;
    },
    [champion],
  );
  useFrame(({ clock }) => {
    if (!champion || !body.current) return;
    if (jump.current.seconds > 0) {
      jump.current.since ??= clock.elapsedTime;
      if (clock.elapsedTime - jump.current.since >= jump.current.seconds / pace.current) clip.current = "triumph";
    }
    const still = reducedMotion || actsVictory.current;
    const { lift, stretch, turn } = cheer(still ? -1 : clock.elapsedTime - CHEER_AFTER_SECONDS);
    body.current.position.y = lift;
    body.current.rotation.y = turn;
    body.current.scale.set(2 - stretch, stretch, 2 - stretch);
  });

  return (
    <>
      <group ref={body}>
        <CharacterModel
          url={(fallen && character.fallenModel) || character.model}
          height={FIGURE_HEIGHT}
          clip={clip}
          speed={pace}
          onClipLengths={onClipLengths}
          fallen={fallen && !character.fallenModel}
          look={look}
        >
          {(figure) => <Outfit figure={figure} character={character} fallen={fallen} />}
        </CharacterModel>
      </group>
      {/* Stuck in the ground: it stays put while he jumps. */}
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
    </>
  );
}
