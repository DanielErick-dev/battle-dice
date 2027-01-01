"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefObject } from "react";
import { Vector3, type Group, type Object3D } from "three";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import type { Player } from "@/game/domain/types";
import type { CharacterClip, CharacterDefinition } from "@/features/characters";
import { RestChair } from "@/features/characters/accessories/RestChair";
import { FireBolt, FireRing, STRIKE_IMPACT } from "@/features/characters/akane/Blaze";
import { ArrowVolley } from "@/features/characters/archer/ArrowVolley";
import { findBone } from "@/features/characters/core/bones";
import { EFFECT_SCALE, FIGURE_HEIGHT } from "@/features/characters/core/figure";
import type { Acting } from "@/features/characters/core/acting";
import type { Act } from "@/features/characters/core/playAct";
import { BallCircle } from "@/features/characters/enchantress/BallCircle";
import { BlackFlameMark } from "@/features/characters/kage/BlackFlameMark";
import { Susanoo } from "@/features/characters/kage/Susanoo";
import { FrostStream } from "@/features/characters/fairy/FrostStream";
import { BendingBurst, burstDelay } from "@/features/characters/tenzai/ElementalVfx";
import { AbilityFlash } from "@/features/match/scene/effects/abilities";
import { PitchFire } from "@/features/match/scene/effects/akane";
import { KnockedBurst, ShoveImpact, UntamedAura } from "@/features/match/scene/effects/bjorn";
import { DashLanding } from "@/features/match/scene/effects/dormantFury";
import { SnowHop } from "@/features/match/scene/effects/fairy";
import { HitBurst } from "@/features/match/scene/effects/impact";
import { Presence } from "@/features/match/scene/effects/morwen";
import { GraveCall } from "@/features/match/scene/effects/necromancer";
import { BendingHands, CLIP_ELEMENTS } from "@/features/match/scene/effects/tenzai";
import { VialThrow } from "@/features/match/scene/effects/transmutation";
import type { TokenEffect, TokenFx } from "@/features/match/scene/effects/types";
import { CHAIR_AT } from "@/features/match/scene/token/poseTimings";
import { Delayed } from "@/features/match/scene/vfx/TrapSmash";
import type { ActEffects, ActShow } from "@/features/menu/stage/Presentation";
import { FIGURE_HEIGHT as STAGE_HEIGHT } from "@/features/menu/stage/layout";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";

/** The match's own effects, as they'd go off on a figure alone in a match. */
const AURA: readonly TokenEffect[] = [AbilityFlash, ShoveImpact, KnockedBurst, SnowHop, GraveCall, Presence];
const GROUND: readonly TokenEffect[] = [DashLanding, HitBurst];
const BODY: readonly TokenEffect[] = [VialThrow];

/** Tiles the spells land on, near enough to be seen on the stage; a tile's top is over its middle. */
const DOWN = -TILE_HEIGHT / 2;
const FEET: Vec3 = [0, DOWN, 0];
const VOLLEY_AT: readonly Vec3[] = [
  [-1.75, DOWN, 0.5],
  [1.8, DOWN, 0.1],
];
const SNOW_AT: Vec3 = [1.6, DOWN, 1.1];
/** He throws side-on (castTurn), so on the stage his fire goes off to the side he faces. */
const FIRE_AT: Vec3 = [2.4, DOWN, 0];
const ORIGIN: Vec3 = [0, 0, 0];
/** The Ball's circle follows figures by id: hers stands at the middle of the stage. */
const DANCER = "dancer";
const DANCERS = { positions: new Map([[DANCER, new Vector3()]]), joints: new Map() };

/** A player as a match opens, for the effects that ask what is going on with them. */
function useLonePlayer(character: CharacterDefinition): Player | undefined {
  const { ability, name } = character;
  return useMemo(
    () => createGame(CLASSIC_BOARD, [{ id: "stage", name, ability }], { seed: 1 }).players[0],
    [ability, name],
  );
}

const off = () => ({ current: false });
const none = () => ({ current: 0 });

/** What the match would tell the figure's effects while it plays this clip (see token/tokenSignals). */
function useStageToken({ character, act, acting }: ActShow): TokenFx | null {
  const player = useLonePlayer(character);
  const [live] = useState(() => ({
    seated: off(),
    bladesOut: off(),
    crackling: off(),
    charged: off(),
    propHeld: off(),
    wandOut: off(),
    stride: none(),
    shown: { current: 1 },
  }));
  if (!player) return null;
  const during = (...clips: CharacterClip[]) => (act && clips.includes(act.clip) ? act.id : null);
  const outburst = during("quake", "tide", "flare", "gust", "converge", "strike", "fume");
  const hurt = during("ouch", "punch");
  return {
    player,
    character,
    color: character.color,
    charred: false,
    isTeleporting: false,
    isArriving: false,
    arriveSeconds: 0,
    isDashing: false,
    isFuryAwake: false,
    isActive: false,
    isPowered: false,
    isResting: false,
    shove: during("shove"),
    shoveAt: during("shove"),
    repels: null,
    punches: null,
    slashes: null,
    eclipsed: null,
    entranced: false,
    hasShoveClip: true,
    knocked: during("knocked"),
    hop: during("hop"),
    hopBurst: during("hop"),
    landing: during("land"),
    dragged: null,
    gate: null,
    cast: null,
    abilityCast: during("cast"),
    fell: null,
    verdict: null,
    outburst: outburst !== null && act ? { id: outburst, clip: act.clip } : null,
    emote: null,
    weeded: null,
    overWall: false,
    hauled: false,
    gripped: false,
    duelling: false,
    hit: hurt === null || act?.clip === "punch" ? null : { id: hurt, strength: 0.7, recoil: true },
    live: { ...live, acting },
  };
}

/** The last clip asked for: what it set off plays out though the clip itself is over. */
function useLast(act: Act | null): Act | null {
  const [last, setLast] = useState(act);
  if (act && act !== last) setLast(act);
  return act ?? last;
}

/** Sized for the board, brought down to the stage. */
function Around(show: ActShow) {
  const { character, act, acting, body } = show;
  const last = useLast(act);
  const token = useStageToken(show);
  const lasting = useStageToken({ ...show, act: last });
  if (!token || !lasting) return null;
  return (
    <group scale={STAGE_HEIGHT / FIGURE_HEIGHT}>
      <group scale={EFFECT_SCALE}>
        <Each effects={AURA} token={lasting} />
        <UntamedAura token={token} />
      </group>
      <Each effects={GROUND} token={lasting} />
      <Each effects={BODY} token={lasting} />
      <Chair character={character} acting={acting} />
      {character.ability === "crimsonBall" && (
        <BallCircle
          dancer={act?.clip === "cast" || act?.clip === "dance" ? DANCER : null}
          grand={act?.clip === "dance"}
          figures={DANCERS}
        />
      )}
      {last && <Spell key={last.id} character={character} clip={last.clip} body={body} />}
    </group>
  );
}

function Each({ effects, token }: { effects: readonly ComponentType<{ token: TokenFx }>[]; token: TokenFx }) {
  return effects.map((Effect, index) => <Effect key={index} token={token} />);
}

/** Seconds into the summoning: it rises, throws someone back, and leaves. */
const SUSANOO_BEATS = [DEFAULT_TIMINGS.summonMs / 1000, 5.2, 9] as const;

function SusanooVisit() {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const timers = SUSANOO_BEATS.map((seconds, index) => window.setTimeout(() => setBeat(index + 1), seconds * 1000));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  return <Susanoo active={beat === 1 || beat === 2} strike={beat >= 2 ? 1 : null} />;
}

/** What the clip does to the board around the figure. */
function Spell({
  character,
  clip,
  body,
}: {
  character: CharacterDefinition;
  clip: CharacterClip;
  body: RefObject<Object3D | null>;
}): ReactNode {
  if (clip in CLIP_ELEMENTS || clip === "converge") {
    const kind = clip === "converge" ? "convergence" : CLIP_ELEMENTS[clip as keyof typeof CLIP_ELEMENTS];
    return (
      <group position={FEET}>
        <Delayed seconds={burstDelay(kind)}>
          <BendingBurst kind={kind} />
        </Delayed>
      </group>
    );
  }
  if (clip === "strike") return <FireRing delay={STRIKE_IMPACT} />;
  if (clip === "ignite")
    return (
      <Delayed seconds={DEFAULT_TIMINGS.kindleMs / 1000}>
        {/* Nearer and smaller than on the board, clear of the panel beside the stage. */}
        <group position={[1.35, DOWN, 0.7]} scale={0.55}>
          <BlackFlameMark position={ORIGIN} color={character.color} />
        </group>
      </Delayed>
    );
  if (clip === "summon") return <SusanooVisit />;
  if (clip !== "cast") return null;
  switch (character.ability) {
    case "arrowRain":
      return (
        <Delayed seconds={character.castImpactSeconds ?? 0}>
          <ArrowVolley from={FEET} targets={VOLLEY_AT} color={character.color} />
        </Delayed>
      );
    case "fireZone":
      return <FireBolt from={FEET} to={FIRE_AT} delay={character.castImpactSeconds} ground />;
    case "fairyBloom":
      return (
        <Delayed seconds={DEFAULT_TIMINGS.frostAimMs / 1000}>
          <Snow body={body} />
        </Delayed>
      );
    default:
      return null;
  }
}

/** Her snow streams from the hand with the wand, wherever it is by then. */
function Snow({ body }: { body: RefObject<Object3D | null> }) {
  const root = useRef<Group>(null);
  const [from, setFrom] = useState<Vector3 | null>(null);
  useFrame(() => {
    const hand = body.current && findBone(body.current, "RightHand");
    if (from || !hand || !root.current) return;
    setFrom(root.current.worldToLocal(hand.getWorldPosition(new Vector3())));
  });
  return <group ref={root}>{from && <FrostStream from={from} to={SNOW_AT} />}</group>;
}

/** Their chair, growing in as they sit. */
function Chair({ character, acting }: { character: CharacterDefinition; acting: RefObject<Acting | null> }) {
  const seated = useRef(false);
  useFrame(() => {
    const now = acting.current;
    seated.current = now?.clip === "rest" || (now?.clip === "sit" && now.seconds > CHAIR_AT);
  });
  return <RestChair seated={seated} chair={character.chair} seat={character.seat} />;
}

function Held({ figure, ...show }: ActShow & { figure: Object3D }) {
  const token = useStageToken(show);
  return (
    token && (
      <>
        <PitchFire token={token} figure={figure} />
        <BendingHands token={token} figure={figure} />
      </>
    )
  );
}

/** Every clip in the viewer whole, with the spells and blows the match shows on it. */
export const ACT_EFFECTS: ActEffects = { around: Around, held: Held };
