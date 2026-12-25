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
import { playAct, type Act } from "@/features/characters/core/playAct";
import { PourStream } from "@/features/characters/alchemist/PourStream";
import { SmokeCloud } from "@/features/characters/alchemist/SmokeCloud";
import { ChairIntro } from "@/features/characters/akane/ChairIntro";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { SCREEN_KISS_LANDS } from "@/features/characters/enchantress/kissToScreen";
import { DESCENT_SECONDS, HeavenDescent, descentHeight } from "@/features/characters/seraphiel/HeavenDescent";
import { ConvergenceAura } from "@/features/characters/tenzai/ElementalVfx";
import { levitationLift, stepLevitation } from "@/features/characters/witch/levitation";
import { LevitationAura } from "@/features/characters/witch/LevitationAura";
import { LevitationBurst } from "@/features/characters/witch/LevitationBurst";
import { useAge } from "@/features/shared/three/useAge";
import type { SamplePlayback } from "@/features/shared/audio/audioEngine";
import type { StageSounds } from "../audio/stageSounds";
import { FigureAttachments, WhileHovering } from "./FigureAttachments";
import { FIGURE_HEIGHT, FLOOR_Y } from "./layout";
import { GUSTS, gustAt, wingStroke } from "./seraphielEntrance";
import { WindGusts, type WingTips } from "./WindGusts";
import { introSchedule, type IntroCue } from "./introSchedule";

/** A levitating character's hover over the pedestal (on top of its float clip's own lift) and bob. */
const HOVER_HEIGHT = 0.36;
/** Tenzai floats much higher, from the very start of his intro. */
const MEDITATE_HEIGHT = 0.95;
const HOVER_BOB = 0.035;
const TIP_RATE = 7;

/** The figure's intro once (when it has one), then its showcase loop; a levitating one rises off the pedestal. */
export function Presentation({
  characterId,
  sounds,
  gustRef,
  onIntro,
  act = null,
  onClips,
}: {
  characterId: CharacterId;
  sounds: StageSounds;
  /** Set every frame to how hard the entrance's wind blows (see seraphielEntrance). */
  gustRef: RefObject<number>;
  /** Told when the intro starts (performance.now() in seconds) and null once gone, for scenery acting on it. */
  onIntro: (at: number | null) => void;
  /** A clip to play over the intro and the showcase. */
  act?: Act | null;
  /** Told which clips this figure has, and how long each one is. */
  onClips?: (lengths: ClipLengths) => void;
}) {
  const character: CharacterDefinition = CHARACTERS[characterId];
  const showcase: CharacterClip = character.levitates || character.meditates ? "float" : "showcase";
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
  /** When the intro started and how long it plays (seconds), for one walking onto the stage. */
  const walk = useRef<{ from: number; seconds: number } | null>(null);
  const stroll = useRef<Group>(null);
  const strolling = useRef(false);
  useFrame(() => {
    const node = stroll.current;
    if (!node || !character.introWalk) return;
    const started = walk.current;
    const progress =
      started && started.seconds > 0 ? Math.min(1, (performance.now() / 1000 - started.from) / started.seconds) : 0;
    // Slowing into her spot over the walk's last stretch.
    const eased = 1 - (1 - progress) ** 1.6;
    strolling.current = started !== null && progress < 1;
    node.position.z = -character.introWalk.distance * FIGURE_HEIGHT * (1 - eased);
  });
  /** Themis's sword, planted in the ground through her intro instead of in her hand. */
  const swordAway = useRef(false);
  /** A hand prop is out through the intro and the showcase, not the plain idle. */
  const propOut = useRef(false);
  /** When she blew her kiss at the screen (performance.now() in seconds), null until then. */
  const kissedAt = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const introLine = useRef<SamplePlayback | null>(null);
  useEffect(() => {
    if (introVoice) sounds.preloadVoice(introVoice.src);
  }, [introVoice, sounds]);
  const clipLengths = useRef<ClipLengths>({});
  const onClipLengths = useCallback(
    (lengths: ClipLengths) => {
      clipLengths.current = lengths;
      onClips?.(lengths);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      introLine.current?.stop();
      onIntro(performance.now() / 1000);
      // Without an intro, straight to the showcase (a levitating one after a beat, to rise).
      const introMs = (lengths.intro ?? 0) * 1000;
      walk.current = {
        from: performance.now() / 1000,
        seconds: Math.min(character.introWalk?.seconds ?? 0, lengths.intro ?? 0) / (character.introSpeed ?? 1),
      };
      const floats = showcase === "float";
      inIntro.current = introMs > 0;
      propOut.current = introMs > 0;
      swordAway.current = false;
      kissedAt.current = null;
      const actions: Record<IntroCue, () => void> = {
        introEnd: () => {
          inIntro.current = false;
          propOut.current = lengths.showcase !== undefined;
        },
        showcase: () => {
          clip.current = showcase;
          hovering.current = floats;
          if (floats) setBurst(performance.now());
        },
        meditateRise: () => (hovering.current = true),
        frostImpact: sounds.groundBreak,
        voice: () => {
          if (introVoice) introLine.current = sounds.voice(introVoice.src);
        },
        kiss: () => {
          kissedAt.current = performance.now() / 1000;
          sounds.blownKiss(SCREEN_KISS_LANDS);
        },
        swordPlant: () => {
          swordAway.current = true;
          sounds.groundBreak();
        },
        swordCatch: () => (swordAway.current = false),
        tip: () => (tipped.current = true),
        pour: () => (pouring.current = true),
        smoke: () => setSmoke(performance.now()),
        pourEnd: () => {
          pouring.current = false;
          tipped.current = false;
        },
      };
      timers.current = introSchedule(character, lengths.intro ?? 0, floats).map(({ at, cue }) =>
        window.setTimeout(actions[cue], at),
      );
    },
    [showcase, character, sounds, introVoice, onIntro, onClips],
  );
  // One already asked for as this figure came in was the last one's: the entrance isn't cut by it.
  const [oldAct] = useState(act?.id);
  useEffect(() => {
    if (!act || act.id === oldAct || act.clip === "intro") return;
    // Whatever was left of the intro is over: its line, its props and the walk in.
    timers.current.forEach((timer) => window.clearTimeout(timer));
    introLine.current?.stop();
    walk.current = { from: 0, seconds: 1 };
    for (const flag of [inIntro, propOut, swordAway, tipped, pouring]) flag.current = false;
    hovering.current = act.clip === "float";
    return playAct(clip, act.clip, clipLengths.current[act.clip], () => {
      clip.current = showcase;
      hovering.current = showcase === "float";
    });
  }, [act, oldAct, showcase]);
  // The next character's intro must not play over this one's line, even one still loading.
  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      introLine.current?.stop();
    },
    [],
  );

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
      <group ref={stroll} position-z={character.introWalk ? -character.introWalk.distance * FIGURE_HEIGHT : 0}>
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
                  strolling={strolling}
                  hovering={hovering}
                  stroke={stroke}
                  tips={entrance ? tips : undefined}
                  swordAway={swordAway}
                  propOut={propOut}
                  tilt={tilt}
                  mouth={mouth}
                  kissedAt={kissedAt}
                />
              )}
            </CharacterModel>
          </group>
        </group>
      </group>
    </group>
  );
}
