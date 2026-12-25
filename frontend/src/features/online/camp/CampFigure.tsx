"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  CHARACTERS,
  type CharacterClip,
  type CharacterDefinition,
  type CharacterId,
  type ClipLengths,
} from "@/features/characters";
import { Outfit } from "@/features/characters/accessories/Outfit";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { playAct } from "@/features/characters/core/playAct";
import { jitter } from "@/features/characters/shared/hash";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import type { Emote } from "../api";
import { type CampSpot, FIGURE_HEIGHT } from "./layout";

interface CampFigureProps {
  characterId: CharacterId;
  spot: CampSpot;
  /** Of the ring at their feet, brighter once they're ready. */
  color: string;
  ready: boolean;
  /** Their last gesture and when they made it: a new moment plays it. */
  emote: Emote | null;
  emoteAt: string | null;
}

/** Someone waiting by the fire, with what they always wear, making the gestures they're asked for. */
export function CampFigure({ characterId, spot, color, ready, emote, emoteAt }: CampFigureProps) {
  const character: CharacterDefinition = CHARACTERS[characterId];
  const clip = useRef<CharacterClip>("idle");
  const lengths = useRef<ClipLengths>({});
  // Figures breathing in step would look like copies.
  const pace = useRef(0.9 + jitter(Math.round(spot.x * 10), 3) * 0.2);
  const onClipLengths = useCallback((found: ClipLengths) => void (lengths.current = found), []);

  // A gesture made before this figure came in isn't news.
  const seen = useRef(emoteAt);
  useEffect(() => {
    if (!emote || !emoteAt || (seen.current !== null && Date.parse(emoteAt) <= Date.parse(seen.current))) return;
    seen.current = emoteAt;
    return playAct(clip, emote, lengths.current[emote], () => (clip.current = "idle"), true);
  }, [emote, emoteAt]);

  return (
    <group position={[spot.x, 0, spot.z]} rotation-y={spot.turn}>
      <CharacterModel
        url={character.model}
        height={FIGURE_HEIGHT}
        clip={clip}
        speed={pace}
        onClipLengths={onClipLengths}
      >
        {(figure) => <Outfit figure={figure} character={character} />}
      </CharacterModel>
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
      <mesh rotation-x={-Math.PI / 2} position-y={0.015}>
        <ringGeometry args={[0.46, ready ? 0.53 : 0.49, 48]} />
        <meshBasicMaterial color={color} transparent opacity={ready ? 0.95 : 0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}
