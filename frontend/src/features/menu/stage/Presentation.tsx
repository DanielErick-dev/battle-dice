"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Vector3, type Group } from "three";
import {
  CHARACTERS,
  type CharacterClip,
  type CharacterDefinition,
  type CharacterId,
  type ClipLengths,
} from "@/features/characters";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { PourStream } from "@/features/characters/alchemist/PourStream";
import { SmokeCloud } from "@/features/characters/alchemist/SmokeCloud";
import { ChairIntro } from "@/features/characters/akane/ChairIntro";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { DESCENT_SECONDS, HeavenDescent, descentHeight } from "@/features/characters/seraphiel/HeavenDescent";
import { ConvergenceAura } from "@/features/characters/tenzai/ElementalVfx";
import { levitationLift, stepLevitation } from "@/features/characters/witch/levitation";
import { LevitationAura } from "@/features/characters/witch/LevitationAura";
import { LevitationBurst } from "@/features/characters/witch/LevitationBurst";
import { useAge } from "@/features/shared/three/useAge";
import type { StageSounds } from "../audio/stageSounds";
import { FigureAttachments, WhileHovering } from "./FigureAttachments";
import { FIGURE_HEIGHT, FLOOR_Y } from "./layout";
import { GUSTS, gustAt, wingStroke } from "./seraphielEntrance";
import { WindGusts, type WingTips } from "./WindGusts";

/** A levitating character's hover over the pedestal (on top of its float clip's own lift) and bob. */
const HOVER_HEIGHT = 0.36;
/** Tenzai floats much higher, from the very start of his intro. */
const MEDITATE_HEIGHT = 0.95;
const HOVER_BOB = 0.035;
/** Without an intro, a levitating character stands a moment before rising, so the lift reads. */
const RISE_DELAY_MS = 600;
// Intro pour (CharacterDefinition.introPourSeconds): tip, pour, and the drops' fall to the floor.
const POUR_TIP_MS = 300;
const POUR_MS = 1000;
const POUR_DROP_MS = 550;
const TIP_RATE = 7;

/** Share of a meditating figure's intro after which it starts to levitate. */
const MEDITATE_RISE_AT = 0.7;

/** The figure's intro once (when it has one), then its showcase loop; a levitating one rises off the pedestal. */
export function Presentation({
  characterId,
  sounds,
  gustRef,
  onIntro,
}: {
  characterId: CharacterId;
  sounds: StageSounds;
  /** Set every frame to how hard the entrance's wind blows (see seraphielEntrance). */
  gustRef: RefObject<number>;
  /** Told when the intro starts (performance.now() in seconds) and null once gone, for scenery acting on it. */
  onIntro: (at: number | null) => void;
}) {
  const character: CharacterDefinition = CHARACTERS[characterId];
  const frost = character.introFrost;
  const showcase: CharacterClip = character.levitates || character.meditates ? "float" : "showcase";
  const pourSeconds = character.introPourSeconds;
  const sword = character.introSword;
  const introVoice = character.introVoice;
  const clip = useRef<CharacterClip>("intro");
  const hovering = useRef(false);
  const hover = useRef<Group>(null);
  /** 0 on the pedestal, 1 hovering at HOVER_HEIGHT. */
  const rise = useRef(0);
  const [burst, setBurst] = useState<number | null>(null);
  const tilt = useRef(0);
  const tipped = useRef(false);
  const pouring = useRef(false);
  const mouth = useRef(new Vector3());
  const [smoke, setSmoke] = useState<number | null>(null);
  const descent = useRef<Group>(null);
  const age = useAge();
  // A winged descent ends in mighty wingbeats whose swing is driven from here (see seraphielEntrance).
  const entrance = character.descends === true && character.wings !== undefined;
  const stroke = useRef<number | null>(null);
  /** Kept up to date by the wings: what the downstrokes shake off flies from there. */
  const [tips] = useState<WingTips>(() => ({ left: new Vector3(), right: new Vector3() }));
  useEffect(() => {
    if (!character.descends) return;
    sounds.heavenDescent();
    const landing = window.setTimeout(sounds.heavenLanding, DESCENT_SECONDS * 1000);
    const beats = entrance
      ? GUSTS.map(({ at, strength }) => window.setTimeout(() => sounds.wingBeat(strength), (at - 0.1) * 1000))
      : [];
    return () => [landing, ...beats].forEach((timer) => window.clearTimeout(timer));
  }, [character.descends, entrance, sounds]);
  useEffect(
    () => () => {
      gustRef.current = 0;
      onIntro(null);
    },
    [gustRef, onIntro],
  );
  useFrame((state, delta) => {
    const since = age(state.clock.elapsedTime);
    if (character.descends && descent.current) descent.current.position.y = descentHeight(since) * FIGURE_HEIGHT;
    if (entrance) {
      stroke.current = wingStroke(since);
      gustRef.current = gustAt(since);
    }
    tilt.current += ((tipped.current ? 1 : 0) - tilt.current) * (1 - Math.exp(-TIP_RATE * delta));
    if (!hover.current) return;
    rise.current = stepLevitation(rise.current, hovering.current, delta);
    const lift = levitationLift(rise.current);
    hover.current.position.y =
      lift * (character.meditates ? MEDITATE_HEIGHT : HOVER_HEIGHT) +
      Math.sin(state.clock.elapsedTime * 1.6) * HOVER_BOB * lift;
  });
  const inIntro = useRef(false);
  /** Themis's sword, planted in the ground through her intro instead of in her hand. */
  const swordAway = useRef(false);
  /** A hand prop is out through the intro and the showcase, not the plain idle. */
  const propOut = useRef(false);
  const timers = useRef<number[]>([]);
  const onClipLengths = useCallback(
    (lengths: ClipLengths) => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      onIntro(performance.now() / 1000);
      // Without an intro, straight to the showcase (a levitating one after a beat, to rise).
      const introMs = (lengths.intro ?? 0) * 1000;
      const floats = showcase === "float";
      inIntro.current = introMs > 0;
      propOut.current = introMs > 0;
      timers.current = [
        window.setTimeout(() => {
          inIntro.current = false;
          propOut.current = lengths.showcase !== undefined;
        }, introMs),
        window.setTimeout(
          () => {
            clip.current = showcase;
            hovering.current = floats;
            if (floats) setBurst(performance.now());
          },
          // Straight on from the intro (it hands over before its end, see shownSeconds): a held last pose looks frozen.
          introMs > 0 ? introMs : floats ? RISE_DELAY_MS : 0,
        ),
      ];
      // Tenzai's intro ends crouched: he starts rising into his floating lotus before it's over, on his own.
      if (introMs > 0 && character.meditates)
        timers.current.push(window.setTimeout(() => (hovering.current = true), introMs * MEDITATE_RISE_AT));
      if (introMs > 0 && frost) timers.current.push(window.setTimeout(sounds.groundBreak, frost.impactSeconds * 1000));
      swordAway.current = false;
      if (introMs > 0 && introVoice)
        timers.current.push(
          window.setTimeout(
            () => sounds.voice(introVoice.src),
            (introVoice.seconds / (character.introSpeed ?? 1)) * 1000,
          ),
        );
      if (introMs > 0 && sword) {
        const speed = character.introSpeed ?? 1;
        timers.current.push(
          window.setTimeout(
            () => {
              swordAway.current = true;
              sounds.groundBreak();
            },
            (sword.plantSeconds / speed) * 1000,
          ),
          window.setTimeout(() => (swordAway.current = false), (sword.catchSeconds / speed) * 1000),
        );
      }
      const pourAt = (pourSeconds ?? Infinity) * 1000;
      if (introMs > 0 && pourAt < introMs) {
        timers.current.push(
          window.setTimeout(() => (tipped.current = true), pourAt),
          window.setTimeout(() => (pouring.current = true), pourAt + POUR_TIP_MS),
          window.setTimeout(() => setSmoke(performance.now()), pourAt + POUR_TIP_MS + POUR_DROP_MS),
          window.setTimeout(
            () => {
              pouring.current = false;
              tipped.current = false;
            },
            pourAt + POUR_TIP_MS + POUR_MS,
          ),
        );
      }
    },
    [showcase, pourSeconds, frost, sounds, sword, character.introSpeed, character.meditates, introVoice, onIntro],
  );
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  return (
    <group position-y={FLOOR_Y}>
      {character.levitates && (
        <>
          <LevitationAura size={FIGURE_HEIGHT} color={character.color} progress={rise} height={HOVER_HEIGHT} />
          {burst !== null && <LevitationBurst key={burst} size={FIGURE_HEIGHT} color={character.color} />}
        </>
      )}
      {character.handProp === "vial" && (
        <>
          <PourStream size={FIGURE_HEIGHT} color={character.color} mouth={mouth} pouring={pouring} />
          {smoke !== null && <SmokeCloud key={smoke} size={FIGURE_HEIGHT} color={character.color} />}
        </>
      )}
      {character.descends && <HeavenDescent size={FIGURE_HEIGHT} color={character.color} />}
      {character.holdsHoe && <PlantedHoe size={FIGURE_HEIGHT} />}
      {character.introChair && <ChairIntro size={FIGURE_HEIGHT} riseSeconds={character.introChair.riseSeconds} />}
      {entrance && <WindGusts tips={tips} />}
      <group ref={descent} position-y={character.descends ? descentHeight(0) * FIGURE_HEIGHT : 0}>
        <group ref={hover}>
          {character.meditates && (
            <WhileHovering hovering={hovering}>
              <ConvergenceAura />
            </WhileHovering>
          )}
          <CharacterModel
            url={character.model}
            height={FIGURE_HEIGHT}
            clip={clip}
            onClipLengths={onClipLengths}
            introSpeed={character.introSpeed}
          >
            {(figure) => (
              <FigureAttachments
                figure={figure}
                character={character}
                inIntro={inIntro}
                hovering={hovering}
                stroke={stroke}
                tips={entrance ? tips : undefined}
                swordAway={swordAway}
                propOut={propOut}
                tilt={tilt}
                mouth={mouth}
              />
            )}
          </CharacterModel>
        </group>
      </group>
    </group>
  );
}
