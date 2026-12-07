"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Vector3, type Group, type Mesh } from "three";
import { isFallen } from "@/game/domain/characters/seraphiel/seraph";
import type { Player } from "@/game/domain/types";
import type { CharacterClip, CharacterDefinition, ClipLengths } from "@/features/characters";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { EFFECT_SCALE, FIGURE_HEIGHT, LEVITATE_HEIGHT } from "@/features/characters/core/figure";
import { levitationLift, stepLevitation } from "@/features/characters/witch/levitation";
import { NameTag } from "@/features/characters/shared/NameTag";
import { RestChair } from "@/features/characters/accessories/RestChair";
import { TOKEN_EFFECTS } from "../effects";
import { WarmGroup } from "../WarmGroup";
import type { TokenEffect, TokenFx, TokenSignals } from "../effects/types";
import { createHitTracker, flinchFor } from "./impact";
import {
  advanceMotion,
  createTokenMotion,
  easeInOut,
  followTarget,
  runPace,
  smoothFollow,
  turnTowards,
} from "./motion";
import { stepPose } from "./pose";
import { figureFooting, figurePositions } from "./figureTrack";
import { createInertia, stepInertia } from "./inertia";
import { actTraits, createTokenActs } from "./poseModel";

interface PlayerTokenProps {
  player: Player;
  character: CharacterDefinition | null;
  /** Ring and placeholder colour. */
  color: string;
  target: Vec3;
  /** Which way the path runs at the target tile: the figure faces it after a leap or a knock-back. */
  pathDirection: Vec3;
  signals: TokenSignals;
  /** Filled every frame with the frost wand's tip (her snow streams from there). */
  wandTip?: Vector3;
  /** "J2 Bruxa" over the head; the seat lifts tags of figures sharing a tile apart. */
  nameTag?: { text: string; seat: number };
  /** Where the one their reaction answers stands (Themis points at whoever her verdict judges). */
  faceToward?: Vec3 | null;
}

/** Name tag height in the effects' units (a figure stands 1.9 tall); figures sharing a tile stack theirs on screen. */
const TAG_HEIGHT = 2;
const TURN_RATE = 12;
const HOP_HEIGHT = 0.9;
const LEVITATE_BOB = 0.12;
/** Sent flying without a knocked clip: how far back the figure reels (radians). */
const KNOCKED_TILT = 0.9;
const SINK_DEPTH = FIGURE_HEIGHT * 1.1;

/** A number 0 to 1 fixed for each player, so no two figures breathe in step. */
function idleSeed(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (hash * 31 + id.charCodeAt(index)) % 1000;
  return hash / 1000;
}

/** A player's figure: follows its target tile by tile as one run, picks its clip and mounts TOKEN_EFFECTS around it. */

export function PlayerToken({
  player,
  character,
  color,
  target,
  pathDirection,
  signals,
  wandTip,
  nameTag,
  faceToward = null,
}: PlayerTokenProps) {
  const { isTeleporting, isArriving, isDashing, isFuryAwake, isActive } = signals;
  // Tenzai floats through his Convergence like the Witch does.
  const isLevitating = player.levitating > 0 || player.tenzai.converged > 0;
  const traits = actTraits(character);
  const fallen = isFallen(player);
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  /** Rises with the figure when it levitates. */
  const effects = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const motion = useRef(createTokenMotion());
  // Its exact place along the path; the group is drawn easing after it.
  const exact = useRef(new Vector3());
  const acts = useRef(createTokenActs());
  const clip = useRef<CharacterClip>("idle");
  const hits = useRef(createHitTracker());
  // Read by the model each frame: a hit's freeze and the run slowing into a stop; the hit's white flash.
  const animationSpeed = useRef(1);
  const flash = useRef(0);
  const pace = useRef(1);
  const lastShown = useRef(new Vector3());
  const clipLengths = useRef<ClipLengths>({});
  const [{ canRest, hasShoveClip }, setClipsHad] = useState({ canRest: false, hasShoveClip: false });
  const onClipLengths = useCallback((lengths: ClipLengths) => {
    setClipsHad({ canRest: lengths.rest !== undefined, hasShoveClip: lengths.shove !== undefined });
    clipLengths.current = lengths;
  }, []);
  // Latched as each act starts, so its burst fires once and outlives the signal.
  const [hopBurst, setHopBurst] = useState<number | null>(null);
  const [shoveAt, setShoveAt] = useState<number | null>(null);
  const [landing, setLanding] = useState<number | null>(null);
  /** Facing without the ability spin on top. */
  const yaw = useRef(0);
  const inertia = useRef(createInertia());
  const stillness = useRef(0);
  // Read by the effects every frame (TokenLive).
  const rise = useRef(0);
  const levitating = useRef(false);
  const seated = useRef(false);
  /** The tile it sat down on: a seated figure only slides over to make room there, never onto another tile. */
  const seatTile = useRef<number | null>(null);
  const bladesOut = useRef(false);
  const crackling = useRef(false);
  const charged = useRef(false);
  const propHeld = useRef(false);
  const wandOut = useRef(false);
  const stride = useRef(0);
  const shown = useRef(1);

  // Its live position, shared by reference: the crows read it to take off as it comes near.
  useEffect(() => {
    const node = group.current;
    if (!node) return;
    figurePositions.set(player.id, node.position);
    return () => {
      figurePositions.delete(player.id);
      figureFooting.delete(player.id);
    };
  }, [player.id]);

  useFrame((state, delta) => {
    levitating.current = isLevitating;
    const node = group.current;
    if (!node) return;

    const way = motion.current;
    const placed = way.lastTarget !== null;
    const now = state.clock.elapsedTime;
    const flinch = flinchFor(hits.current, signals.hit, now);
    // Frozen on a hit: the figure holds where it is, mid-step.
    const moving = delta * flinch.timeScale;
    followTarget(
      way,
      exact.current,
      target,
      pathDirection,
      {
        travel: isDashing ? "dash" : isTeleporting ? "teleport" : "walk",
        seated: seated.current && seatTile.current === player.position,
        // Not Bjorn's step up to the one he shoves: that must land on the playback's beat, not brake.
        arriving: isArriving && signals.shove === null,
        arriveSeconds: signals.arriveSeconds,
      },
      player.position,
    );
    const stepped = advanceMotion(way, exact.current, moving);
    if (!placed) node.position.copy(exact.current);
    lastShown.current.copy(node.position);
    const travelled = smoothFollow(way, node.position, exact.current, stepped, moving);
    const drawnSpeed = moving > 0 ? node.position.distanceTo(lastShown.current) / moving : 0;
    const paced = travelled.segment?.motion === "run" ? runPace(drawnSpeed) : 1;
    pace.current += (paced - pace.current) * Math.min(1, delta * 10);

    if (ring.current) {
      ring.current.scale.setScalar(isActive ? 1 + Math.sin(state.clock.elapsedTime * 4) * 0.08 : 1);
    }

    const pose = stepPose(acts.current, {
      now,
      delta,
      signals,
      levitating: isLevitating,
      traits,
      lengths: clipLengths.current,
      canRest,
      motion: travelled,
      heading: way.heading,
      path: pathDirection,
      position: [node.position.x, node.position.y, node.position.z],
      faceToward,
    });
    way.heading = pose.heading;
    if (pose.landingAt !== null) setLanding(pose.landingAt);
    if (pose.shoveAt !== null) setShoveAt(pose.shoveAt);
    if (pose.hopBurst !== null) setHopBurst(pose.hopBurst);
    clip.current = pose.clip;
    animationSpeed.current = flinch.timeScale * (pose.clip === "run" ? pace.current : 1);
    stride.current = pose.clip === "run" && !pose.hidden ? pace.current * flinch.timeScale : 0;
    flash.current = flinch.flash < 0.01 ? 0 : flinch.flash;
    seated.current = pose.seated;
    seatTile.current = pose.seated ? (seatTile.current ?? player.position) : null;
    crackling.current = pose.crackling;
    charged.current = isFuryAwake;
    bladesOut.current = pose.bladesOut;
    propHeld.current = pose.propHeld;
    wandOut.current = pose.wandOut;
    if (body.current) body.current.visible = !pose.hidden && !pose.gone;
    shown.current = pose.hidden || pose.gone || isDashing ? 0 : 1 - pose.sunk;
    if (ring.current) ring.current.visible = !pose.hidden;
    if (effects.current) effects.current.visible = !pose.hidden;

    rise.current = stepLevitation(rise.current, isLevitating, delta);
    const lift = levitationLift(rise.current);
    figureFooting.set(player.id, shown.current > 0.5 && lift < 0.05 && pose.spin === 0 ? 1 : 0);
    const hover = lift * LEVITATE_HEIGHT + Math.sin(now * 1.6) * LEVITATE_BOB * lift;

    if (way.heading !== null) yaw.current = turnTowards(yaw.current, way.heading + pose.turn, delta * TURN_RATE);
    // The body's weight: speed along its facing, read from where it was drawn last frame.
    const along =
      moving > 0
        ? ((node.position.x - lastShown.current.x) * Math.sin(yaw.current) +
            (node.position.z - lastShown.current.z) * Math.cos(yaw.current)) /
          moving
        : 0;
    const free = travelled.segment?.motion === "run" || (pose.clip === "brake" && !pose.seated);
    inertia.current = stepInertia(inertia.current, free ? along : 0, yaw.current, moving, free && !pose.hidden);
    if (body.current) {
      body.current.position.y =
        Math.sin(Math.PI * pose.spin) * HOP_HEIGHT + hover - pose.sunk * SINK_DEPTH - flinch.dip;
      body.current.rotation.y = yaw.current + easeInOut(pose.spin) * Math.PI * 2;
      // A hit pushes the figure back along its facing, against any lunge.
      const forward = pose.lunge - flinch.stagger;
      body.current.position.x = Math.sin(yaw.current) * forward;
      body.current.position.z = Math.cos(yaw.current) * forward;
      // Yaw first, then the tilt back.
      body.current.rotation.order = "YXZ";
      body.current.rotation.x = -pose.reel * KNOCKED_TILT - flinch.lean + inertia.current.pitch;
      // Standing still it breathes and shifts its weight now and then, each figure on its own rhythm.
      const still = pose.clip === "idle" && travelled.settled ? 1 : 0;
      stillness.current += (still - stillness.current) * Math.min(1, delta * 2);
      const own = idleSeed(player.id);
      const breath = Math.sin(now * 1.7 + own * 6) * 0.007 * stillness.current;
      body.current.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);
      const sway = (Math.sin(now * 0.31 + own * 11) * 0.6 + Math.sin(now * 0.53 + own * 3) * 0.4) * stillness.current;
      body.current.rotation.z = -inertia.current.roll + sway * 0.014;
    }
    if (effects.current) effects.current.position.y = hover;
  });

  const token: TokenFx = {
    ...signals,
    player,
    character,
    color,
    charred: fallen && !character?.fallenModel,
    wandTip,
    live: { rise, levitating, seated, bladesOut, crackling, charged, propHeld, wandOut, stride, shown },
    hopBurst,
    shoveAt,
    landing,
    hasShoveClip,
  };
  const model = character && (fallen && character.fallenModel ? character.fallenModel : character.model);

  return (
    <group ref={group}>
      <group ref={effects} scale={EFFECT_SCALE}>
        {nameTag && <NameTag text={nameTag.text} color={color} active={isActive} y={TAG_HEIGHT} stack={nameTag.seat} />}
        <TokenEffects effects={TOKEN_EFFECTS.aura} token={token} />
      </group>
      <TokenEffects effects={TOKEN_EFFECTS.ground} token={token} />
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[0.62, 0.75, 48]} />
        <meshBasicMaterial color={color} transparent opacity={isActive ? 0.9 : 0.35} toneMapped={false} />
      </mesh>

      <group ref={body}>
        <TokenEffects effects={TOKEN_EFFECTS.body} token={token} />
        {model ? (
          <Suspense fallback={<Placeholder color={color} />}>
            <CharacterModel
              url={model}
              height={FIGURE_HEIGHT}
              clip={clip}
              onClipLengths={onClipLengths}
              fallen={token.charred}
              speed={animationSpeed}
              flash={flash}
            >
              {(figure) =>
                TOKEN_EFFECTS.figure.map((Effect, index) => (
                  <Suspense key={index} fallback={null}>
                    <Effect token={token} figure={figure} />
                  </Suspense>
                ))
              }
            </CharacterModel>
          </Suspense>
        ) : (
          <Placeholder color={color} />
        )}
        {canRest && (
          <Suspense fallback={null}>
            <RestChair
              seated={seated}
              chair={fallen ? character?.fallenChair : character?.chair}
              seat={fallen ? undefined : character?.seat}
            />
          </Suspense>
        )}
      </group>
    </group>
  );
}

/** Each effect waits for its own models apart: one still loading never blanks the figure or the scene. */
function TokenEffects({ effects, token }: { effects: readonly TokenEffect[]; token: TokenFx }) {
  return (
    <WarmGroup>
      {effects.map((Effect, index) => (
        <Suspense key={index} fallback={null}>
          <Effect token={token} />
        </Suspense>
      ))}
    </WarmGroup>
  );
}

/** Stand-in figure while a model loads, or for a player without one. */
function Placeholder({ color }: { color: string }) {
  return (
    <mesh position-y={0.55} castShadow>
      <capsuleGeometry args={[0.24, 0.5, 8, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} roughness={0.35} />
    </mesh>
  );
}
