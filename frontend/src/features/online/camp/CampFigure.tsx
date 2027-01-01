"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Object3D } from "three";
import {
  CHARACTERS,
  type CharacterClip,
  type CharacterDefinition,
  type CharacterId,
  type ClipLengths,
} from "@/features/characters";
import { Outfit } from "@/features/characters/accessories/Outfit";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { lookOf } from "@/features/characters/looks";
import { playAct } from "@/features/characters/core/playAct";
import { jitter } from "@/features/characters/shared/hash";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { GroundMark } from "@/features/match/scene/token/GroundMark";
import type { Emote } from "@/game/application/party";
import { Gaze } from "./Gaze";
import { type CampSpot, FIGURE_HEIGHT } from "./layout";
import { nextMood } from "./moods";

interface CampFigureProps {
  characterId: CharacterId;
  spot: CampSpot;
  look: string | null;
  /** Who stands beside them, to talk to. */
  neighbour: CampSpot | null;
  /** Of the light at their feet, brighter once they're ready. */
  color: string;
  ready: boolean;
  /** Their last gesture and when they made it: a new moment plays it. */
  emote: Emote | null;
  emoteAt: string | null;
}

/** Someone waiting by the fire, with what they always wear, making the gestures they're asked for. */
export function CampFigure({ characterId, look, spot, neighbour, color, ready, emote, emoteAt }: CampFigureProps) {
  const character: CharacterDefinition = CHARACTERS[characterId];
  const clip = useRef<CharacterClip>("idle");
  const lengths = useRef<ClipLengths>({});
  // Figures breathing in step would look like copies.
  const pace = useRef(0.9 + jitter(Math.round(spot.x * 10), 3) * 0.2);
  const onClipLengths = useCallback((found: ClipLengths) => void (lengths.current = found), []);

  const [body, setBody] = useState<Object3D | null>(null);
  const looking = useRef(1);
  const talking = useRef(false);
  const rest = useCallback(() => {
    clip.current = "idle";
    looking.current = 1;
    talking.current = false;
  }, []);

  // A gesture made before this figure came in isn't news.
  const seen = useRef(emoteAt);
  useEffect(() => {
    if (!emote || !emoteAt || (seen.current !== null && Date.parse(emoteAt) <= Date.parse(seen.current))) return;
    seen.current = emoteAt;
    looking.current = 0;
    return playAct(clip, emote, lengths.current[emote], rest, true);
  }, [emote, emoteAt, rest]);

  // Left to themselves they warm their hands or chat; a gesture asked for always comes first.
  const beside = neighbour !== null;
  useEffect(() => {
    let cancel = () => {};
    let timer = 0;
    const wait = () => {
      const { mood, after } = nextMood(Math.random, beside);
      timer = window.setTimeout(() => {
        if (clip.current === "idle" && !document.hidden) {
          talking.current = mood === "chat";
          looking.current = mood === "chat" ? 0.8 : 0.4;
          cancel();
          cancel = playAct(clip, mood, lengths.current[mood], rest, true);
        }
        wait();
      }, after * 1000);
    };
    wait();
    return () => {
      window.clearTimeout(timer);
      cancel();
    };
  }, [beside, rest]);

  return (
    <group position={[spot.x, 0, spot.z]} rotation-y={spot.turn}>
      <CharacterModel
        url={character.model}
        height={FIGURE_HEIGHT}
        clip={clip}
        speed={pace}
        onClipLengths={onClipLengths}
        look={lookOf(characterId, look)}
      >
        {(figure) => (
          <>
            <Outfit figure={figure} character={character} />
            <Told figure={figure} onFigure={setBody} />
          </>
        )}
      </CharacterModel>
      {body && <Gaze figure={body} spot={spot} neighbour={neighbour} level={looking} talking={talking} />}
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
      <group scale={0.62}>
        <GroundMark ref={null} color={color} active={ready} />
      </group>
    </group>
  );
}

/** Hands the figure up once its model has loaded. */
function Told({ figure, onFigure }: { figure: Object3D; onFigure: (figure: Object3D) => void }) {
  useEffect(() => onFigure(figure), [figure, onFigure]);
  return null;
}
