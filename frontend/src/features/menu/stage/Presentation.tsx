"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type RefObject } from "react";
import { Vector3, type Group, type Object3D } from "three";
import {
  formOf,
  type CharacterClip,
  type CharacterDefinition,
  type CharacterId,
  type ClipLengths,
} from "@/features/characters";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { handsFull, type Acting } from "@/features/characters/core/acting";
import { playAct, type Act } from "@/features/characters/core/playAct";
import { PourStream } from "@/features/characters/alchemist/PourStream";
import { SmokeCloud } from "@/features/characters/alchemist/SmokeCloud";
import { ChairIntro } from "@/features/characters/akane/ChairIntro";
import { PlantedHoe } from "@/features/characters/vinicius/HeldHoe";
import { SCREEN_KISS_LANDS } from "@/features/characters/enchantress/kissToScreen";
import { DESCENT_SECONDS, HeavenDescent, descentHeight } from "@/features/characters/seraphiel/HeavenDescent";
import { ConvergenceAura } from "@/features/characters/tenzai/ElementalVfx";
import { levitationLift, stepLevitation } from "@/features/characters/tenzai/levitation";
import { bowShot } from "@/features/characters/archer/bowShot";
import { approach } from "@/features/characters/shared/easing";
import { useAge } from "@/features/shared/three/useAge";
import type { SamplePlayback } from "@/features/shared/audio/audioEngine";
import type { StageSounds } from "../audio/stageSounds";
import { FigureAttachments, WhileHovering } from "./FigureAttachments";
import { FIGURE_HEIGHT, FLOOR_Y } from "./layout";
import { GUSTS, gustAt, wingStroke } from "./seraphielEntrance";
import { WindGusts, type WingTips } from "./WindGusts";
import { unchainedGust, unchainedStroke } from "./fallenEntrance";
import { introSchedule, type IntroCue } from "./introSchedule";

/** Tenzai's hover over the pedestal (on top of his float clip's own lift), from the very start of his intro, and its bob. */
const MEDITATE_HEIGHT = 0.95;
const HOVER_BOB = 0.035;
const TIP_RATE = 7;

/** Into her kiss clip, when the heart starts to swell on her lips. */
const KISS_SECONDS = 1.03;
/** Clips he floats through in his Convergence (Tenzai). */
const AFLOAT: ReadonlySet<CharacterClip> = new Set(["float", "meditate", "lotus"]);
/** Turned this far side-on (radians) to shoot, or the bow would hide her face. */
const SHOT_TURN = 0.95;
const SHOT_TURN_RATE = 4;
/** Clips lightning trails the limbs through (the Monk's dash). */
const CRACKLING: ReadonlySet<CharacterClip> = new Set(["dash", "land"]);

/** What a clip shows of the ability it belongs to, given by whoever opens the stage (see codex/ActEffects). */
export interface ActEffects {
  /** Round the figure, standing at its feet and turning with it. */
  around: ComponentType<ActShow>;
  /** On its bones. */
  held: ComponentType<ActShow & { figure: Object3D }>;
}

export interface ActShow {
  character: CharacterDefinition;
  /** The clip asked for, never the entrance; null between clips. */
  act: Act | null;
  acting: RefObject<Acting | null>;
  /** The figure on the stage, once it's there. */
  body: RefObject<Object3D | null>;
}

/** The figure's intro once (when it has one), then its showcase loop; a levitating one rises off the pedestal. */
export function Presentation({
  characterId,
  fallen = false,
  sounds,
  gustRef,
  onIntro,
  act = null,
  calm = false,
  onActEnd,
  onClips,
  effects: Effects,
}: {
  characterId: CharacterId;
  /** In their second form (see formOf). */
  fallen?: boolean;
  sounds: StageSounds;
  /** Set every frame to how hard the entrance's wind blows (see seraphielEntrance). */
  gustRef: RefObject<number>;
  /** Told when the intro starts (performance.now() in seconds) and null once gone, for scenery acting on it. */
  onIntro: (at: number | null) => void;
  /** A clip to play over the intro and the showcase. */
  act?: Act | null;
  /** Between clips it just breathes, instead of its showcase or its hover. */
  calm?: boolean;
  /** Told once a clip asked for has played out. */
  onActEnd?: (id: number) => void;
  /** Told which clips this figure has, and how long each one is. */
  onClips?: (lengths: ClipLengths) => void;
  effects?: ActEffects;
}) {
  const character: CharacterDefinition = formOf(characterId, fallen);
  const showcase: CharacterClip = character.meditates ? "float" : "showcase";
  const introVoice = character.introVoice;
  /** Read by timers set long before the viewer asks for calm. */
  const resting = useRef<CharacterClip>(calm ? "idle" : showcase);
  useEffect(() => {
    resting.current = calm ? "idle" : showcase;
  }, [calm, showcase]);
  const clip = useRef<CharacterClip>("intro");
  const hovering = useRef(false);
  const hover = useRef<Group>(null);
  /** 0 on the pedestal, 1 hovering at MEDITATE_HEIGHT. */
  const rise = useRef(0);
  const tilt = useRef(0);
  const tipped = useRef(false);
  const pouring = useRef(false);
  const mouth = useRef(new Vector3());
  const [smoke, setSmoke] = useState<number | null>(null);
  const descent = useRef<Group>(null);
  const age = useAge();
  /** The entrance was cut short: down on the ground at once. */
  const landed = useRef(false);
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
  /** When the intro started (performance.now() in seconds), null outside it. */
  const introFrom = useRef<number | null>(null);
  useEffect(
    () => () => {
      gustRef.current = 0;
      onIntro(null);
    },
    [gustRef, onIntro],
  );
  useFrame((state, delta) => {
    const since = landed.current ? Infinity : age(state.clock.elapsedTime);
    if (character.descends && descent.current) descent.current.position.y = descentHeight(since) * FIGURE_HEIGHT;
    if (entrance) {
      stroke.current = wingStroke(since);
      gustRef.current = gustAt(since);
    }
    if (character.introBurstSeconds !== undefined) {
      const loose =
        introFrom.current === null
          ? Infinity
          : performance.now() / 1000 - introFrom.current - character.introBurstSeconds;
      stroke.current = unchainedStroke(loose);
      gustRef.current = unchainedGust(loose);
    }
    tilt.current += ((tipped.current ? 1 : 0) - tilt.current) * (1 - Math.exp(-TIP_RATE * delta));
    if (!hover.current) return;
    rise.current = stepLevitation(rise.current, hovering.current, delta);
    const lift = levitationLift(rise.current);
    hover.current.position.y = lift * MEDITATE_HEIGHT + Math.sin(state.clock.elapsedTime * 1.6) * HOVER_BOB * lift;
  });
  const clipLengths = useRef<ClipLengths>({});
  const inIntro = useRef(false);
  /** A hand prop is out through the intro and the showcase, not the plain idle. */
  const propOut = useRef(false);
  /** The clip under way and when it started (performance.now() in seconds). */
  const playing = useRef<{ clip: CharacterClip; from: number } | null>(null);
  const acting = useRef<Acting | null>(null);
  const body = useRef<Object3D | null>(null);
  const bladesOut = useRef(false);
  const wandOut = useRef(false);
  const lightningOut = useRef(false);
  const vialOut = useRef(false);
  const seated = useRef(false);
  const aside = useRef<Group>(null);
  useFrame((_, delta) => {
    const now = playing.current;
    acting.current = now && { clip: now.clip, seconds: performance.now() / 1000 - now.from };
    const hands = handsFull(character, acting.current, clipLengths.current);
    bladesOut.current = inIntro.current || hands.blades;
    wandOut.current = inIntro.current || hands.wand;
    lightningOut.current = inIntro.current || (now !== null && CRACKLING.has(now.clip));
    vialOut.current = propOut.current || hands.vial;
    seated.current = now?.clip === "rest" || now?.clip === "sit";
    if (aside.current)
      aside.current.rotation.y = approach(
        aside.current.rotation.y,
        bowShot(character.bow, acting.current) ? SHOT_TURN : 0,
        SHOT_TURN_RATE,
        delta,
      );
  });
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
  /** When she blew her kiss at the screen (performance.now() in seconds), null until then. */
  const kissedAt = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const introLine = useRef<SamplePlayback | null>(null);
  useEffect(() => {
    if (introVoice) sounds.preloadVoice(introVoice.src);
  }, [introVoice, sounds]);
  /** The clip asked for as this figure came in: the entrance itself, or the last figure's, which doesn't cut it. */
  const [cameWith] = useState(act);
  /** Brought in already calm, with nothing asked for: no entrance at all. */
  const [quiet] = useState(calm && !act);
  const onClipLengths = useCallback(
    (lengths: ClipLengths) => {
      clipLengths.current = lengths;
      onClips?.(lengths);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      introLine.current?.stop();
      if (quiet) return;
      onIntro(performance.now() / 1000);
      // Without an intro, straight to the showcase (a levitating one after a beat, to rise).
      const introMs = (lengths.intro ?? 0) * 1000;
      walk.current = {
        from: performance.now() / 1000,
        seconds: Math.min(character.introWalk?.seconds ?? 0, lengths.intro ?? 0) / (character.introSpeed ?? 1),
      };
      introFrom.current = introMs > 0 ? performance.now() / 1000 : null;
      const floats = showcase === "float";
      inIntro.current = introMs > 0;
      playing.current = introMs > 0 ? { clip: "intro", from: performance.now() / 1000 } : null;
      propOut.current = introMs > 0;
      swordAway.current = false;
      kissedAt.current = null;
      const actions: Record<IntroCue, () => void> = {
        introEnd: () => {
          inIntro.current = false;
          playing.current = null;
          propOut.current = lengths.showcase !== undefined;
        },
        showcase: () => {
          clip.current = resting.current;
          hovering.current = resting.current === "float";
          if (cameWith) onActEnd?.(cameWith.id);
        },
        meditateRise: () => (hovering.current = true),
        frostImpact: sounds.groundBreak,
        burst: () => {
          sounds.groundBreak();
          sounds.wingBeat(1);
        },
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
    [showcase, character, sounds, introVoice, onIntro, onClips, onActEnd, cameWith, quiet],
  );
  /** Whatever was left of the intro is over: its line, its props, the walk in and the descent. */
  const endIntro = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    introLine.current?.stop();
    walk.current = { from: 0, seconds: 1 };
    landed.current = true;
    introFrom.current = null;
    playing.current = null;
    kissedAt.current = null;
    for (const flag of [inIntro, propOut, swordAway, tipped, pouring]) flag.current = false;
  }, []);
  useEffect(() => {
    if (!act || act.id === cameWith?.id || act.clip === "intro") return;
    endIntro();
    hovering.current = AFLOAT.has(act.clip) && character.meditates === true;
    playing.current = { clip: act.clip, from: performance.now() / 1000 };
    if (act.clip === "kiss") {
      const kiss = window.setTimeout(() => {
        kissedAt.current = performance.now() / 1000;
        sounds.blownKiss(SCREEN_KISS_LANDS);
      }, KISS_SECONDS * 1000);
      timers.current.push(kiss);
    }
    return playAct(clip, act.clip, clipLengths.current[act.clip], () => {
      clip.current = resting.current;
      hovering.current = resting.current === "float";
      playing.current = null;
      onActEnd?.(act.id);
    });
  }, [act, cameWith, onActEnd, endIntro, character, sounds]);
  // Asked for calm, whatever is going on settles into breathing; the entrance asked for in the viewer plays whole.
  useEffect(() => {
    if (!calm || act) return;
    endIntro();
    clip.current = "idle";
    hovering.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as the viewer opens, not as each clip ends
  }, [calm, endIntro]);
  // The next character's intro must not play over this one's line, even one still loading.
  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      introLine.current?.stop();
    },
    [],
  );

  const hands = { blades: bladesOut, wand: wandOut, lightning: lightningOut };
  const show: ActShow = { character, act: act?.clip === "intro" ? null : act, acting, body };

  return (
    <group position-y={FLOOR_Y}>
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
            <group ref={aside}>
              {character.meditates && (
                <WhileHovering hovering={hovering}>
                  <ConvergenceAura />
                </WhileHovering>
              )}
              {Effects && (
                <Suspense fallback={null}>
                  <Effects.around {...show} />
                </Suspense>
              )}
              <CharacterModel
                url={character.model}
                height={FIGURE_HEIGHT}
                clip={clip}
                onClipLengths={onClipLengths}
                introSpeed={character.introSpeed}
              >
                {(figure) => (
                  <>
                    {Effects && (
                      <Suspense fallback={null}>
                        <BodyRef bodyRef={body} figure={figure} />
                        <Effects.held {...show} figure={figure} />
                      </Suspense>
                    )}
                    <FigureAttachments
                      figure={figure}
                      character={character}
                      inIntro={inIntro}
                      acting={acting}
                      hands={hands}
                      seated={seated}
                      strolling={strolling}
                      hovering={hovering}
                      stroke={stroke}
                      tips={entrance ? tips : undefined}
                      swordAway={swordAway}
                      propOut={vialOut}
                      tilt={tilt}
                      mouth={mouth}
                      kissedAt={kissedAt}
                    />
                  </>
                )}
              </CharacterModel>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

/** Hands the figure to the effects standing round it. */
function BodyRef({ bodyRef, figure }: { bodyRef: RefObject<Object3D | null>; figure: Object3D }) {
  useEffect(() => {
    bodyRef.current = figure;
    return () => void (bodyRef.current = null);
  }, [bodyRef, figure]);
  return null;
}
