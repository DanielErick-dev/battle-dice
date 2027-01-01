"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Vector3, type Group, type Mesh } from "three";
import { isFallen } from "@/game/domain/characters/seraphiel/seraph";
import type { Player } from "@/game/domain/types";
import { characterIdFor, type CharacterClip, type CharacterDefinition, type ClipLengths } from "@/features/characters";
import { lookOf } from "@/features/characters/looks";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { handsFull, type Acting } from "@/features/characters/core/acting";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { EFFECT_SCALE, FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { BEAST_MS } from "@/features/characters/morwen/beastTiming";
import { NameTag } from "@/features/characters/shared/NameTag";
import { RestChair } from "@/features/characters/accessories/RestChair";
import { TOKEN_EFFECTS } from "../effects";
import type { TokenFx, TokenSignals } from "../effects/types";
import { createHitTracker, flinchFor } from "./impact";
import { FOOTFALL_SECONDS, stepFootfall } from "./footfall";
import {
  advanceMotion,
  createTokenMotion,
  followTarget,
  headingOf,
  runPace,
  smoothFollow,
  turnTowards,
} from "./motion";
import { stepPose } from "./pose";
import { stepGulp, type Gulp, type GulpSignal } from "./gulp";
import { isDown, mauledClip, stepMaul, type Maul, type MaulSignal } from "./maul";
import { bodyPose, idleSeed } from "./bodyPose";
import { Placeholder, TokenEffects } from "./TokenParts";
import { figureFooting, figureMounts, figurePositions } from "./figureTrack";
import { CaughtLeg } from "./CaughtLeg";
import { FigureJoints } from "./FigureJoints";
import { FigureShadow } from "./FigureShadow";
import { GroundMark } from "./GroundMark";
import { ndcToCss, tokenScreen, type ScreenPoint } from "./tokenScreen";
import { createInertia, stepInertia } from "./inertia";
import { actTraits, createTokenActs } from "./poseModel";

interface PlayerTokenProps {
  player: Player;
  character: CharacterDefinition | null;
  /** Ground light and placeholder colour. */
  color: string;
  /** Their team's colour, in a wider wisp of light around their own. */
  teamColor?: string;
  target: Vec3;
  /** Below 1 when a long row of seats shares the tile (see crowdChairScale). */
  chairScale?: number;
  /** Which way the path runs at the target tile: the figure faces it after a leap or a knock-back. */
  pathDirection: Vec3;
  signals: TokenSignals;
  /** Filled every frame with the frost wand's tip (her snow streams from there). */
  wandTip?: Vector3;
  /** "J2 Bruxa" over the head; the seat lifts tags of figures sharing a tile apart. */
  nameTag?: { text: string; seat: number; group?: string };
  /** Where the one their reaction answers stands (Themis points at whoever her verdict judges). */
  faceToward?: Vec3 | null;
  /** Going into a frog's mouth, or held inside it. */
  gulp?: GulpSignal | null;
  /** In the wolf's jaws. */
  maul?: MaulSignal | null;
  /** A foot landing as it runs (for the footstep sound); left out where the figure is unseen. */
  onFootfall?: () => void;
}

/** Name tag height in the effects' units (a figure stands 1.9 tall); figures sharing a tile stack theirs on screen. */
const TAG_HEIGHT = 2;
const TURN_RATE = 12;
/** Where a card flying at the figure lands: about its chest. */
const CHEST_HEIGHT = FIGURE_HEIGHT * 0.55;
const projected = new Vector3();

/** A player's figure: follows its target tile by tile as one run, picks its clip and mounts TOKEN_EFFECTS around it. */

export function PlayerToken({
  player,
  character,
  color,
  teamColor,
  target,
  chairScale = 1,
  pathDirection,
  signals,
  wandTip,
  nameTag,
  faceToward = null,
  gulp = null,
  maul = null,
  onFootfall,
}: PlayerTokenProps) {
  const { isTeleporting, isArriving, isDashing, isFuryAwake, isActive } = signals;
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
  const gulped = useRef<Gulp | null>(null);
  const mauled = useRef<Maul | null>(null);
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
  const seated = useRef(false);
  /** The tile it sat down on: a seated figure only slides over to make room there, never onto another tile. */
  const seatTile = useRef<number | null>(null);
  const bladesOut = useRef(false);
  const crackling = useRef(false);
  const charged = useRef(false);
  const propHeld = useRef(false);
  const wandOut = useRef(false);
  const acting = useRef<Acting | null>(null);
  const stride = useRef(0);
  const shown = useRef(1);
  const untilFootfall = useRef(FOOTFALL_SECONDS / 2);
  const onScreen = useRef<ScreenPoint>({ x: 0, y: 0 });

  // Its live position, shared by reference: the crows read it to take off as it comes near.
  useEffect(() => {
    const node = group.current;
    if (!node) return;
    figurePositions.set(player.id, node.position);
    return () => {
      figurePositions.delete(player.id);
      figureFooting.delete(player.id);
      tokenScreen.delete(player.id);
    };
  }, [player.id]);

  useFrame((state, delta) => {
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
        travel: isDashing
          ? "dash"
          : signals.gate || signals.dragged?.willing
            ? "gate"
            : isTeleporting
              ? "teleport"
              : "walk",
        seated: seated.current && seatTile.current === player.position,
        // Not Bjorn's step up to the one he shoves: that must land on the playback's beat, not brake.
        arriving: isArriving && signals.shove === null,
        arriveSeconds: signals.arriveSeconds,
        dragSeconds: maul ? BEAST_MS.haulStep / 1000 : undefined,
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

    const pose = stepPose(acts.current, {
      now,
      delta,
      signals,
      traits,
      lengths: clipLengths.current,
      canRest,
      motion: travelled,
      heading: way.heading,
      path: pathDirection,
      position: [node.position.x, node.position.y, node.position.z],
      faceToward,
    });
    const gulping = stepGulp(gulped.current, gulp, [node.position.x, node.position.y, node.position.z], now);
    gulped.current = gulping.gulp;
    way.heading = gulp ? (headingOf(gulping.gulp?.way ?? pathDirection) ?? pose.heading) : pose.heading;
    mauled.current = stepMaul(mauled.current, maul, travelled.travelling, now, clipLengths.current.getUp ?? 0);
    const down = isDown(mauled.current);
    const inJaws = down || mauled.current?.stage === "caught";
    // Taken from behind: facing the road ahead all along, so they end up facing it too.
    if (inJaws) way.heading = headingOf(pathDirection) ?? pose.heading;
    if (pose.landingAt !== null) setLanding(pose.landingAt);
    if (pose.shoveAt !== null) setShoveAt(pose.shoveAt);
    if (pose.hopBurst !== null) setHopBurst(pose.hopBurst);
    const mount = figureMounts.get(player.id);
    clip.current = mauled.current ? mauledClip(mauled.current, pose.clip) : mount?.seated ? "rest" : pose.clip;
    animationSpeed.current = flinch.timeScale * (pose.clip === "run" ? pace.current : 1);
    // Carried, it is the creature under them that walks.
    stride.current = pose.clip === "run" && !pose.hidden && !mount ? pace.current * flinch.timeScale : 0;
    const footfall = stepFootfall(untilFootfall.current, delta, stride.current);
    untilFootfall.current = footfall.left;
    if (footfall.fell) onFootfall?.();
    // Dragged along the ground they raise as much dust as at a run.
    if (mauled.current?.stage === "down") stride.current = 1;
    flash.current = flinch.flash < 0.01 ? 0 : flinch.flash;
    seated.current = pose.seated;
    seatTile.current = pose.seated ? (seatTile.current ?? player.position) : null;
    crackling.current = pose.crackling;
    charged.current = isFuryAwake;
    acting.current = pose.acting;
    const hands = handsFull(character, pose.acting, clipLengths.current);
    bladesOut.current = hands.blades;
    propHeld.current = hands.vial;
    wandOut.current = hands.wand;
    if (body.current) body.current.visible = !pose.hidden && !pose.gone && gulping.through > 0;
    shown.current = pose.hidden || pose.gone || isDashing ? 0 : Math.min(1 - pose.sunk, pose.through, gulping.through);
    if (ring.current) ring.current.visible = !pose.hidden;
    if (effects.current) {
      effects.current.visible = !pose.hidden;
      if (mount) effects.current.position.copy(mount.offset);
      else effects.current.position.set(0, 0, 0);
    }

    figureFooting.set(player.id, shown.current > 0.5 && pose.spin === 0 ? 1 : 0);

    if (mount) yaw.current = mount.yaw;
    else if (way.heading !== null) yaw.current = turnTowards(yaw.current, way.heading + pose.turn, delta * TURN_RATE);
    // The body's weight: speed along its facing, read from where it was drawn last frame.
    const along =
      moving > 0
        ? ((node.position.x - lastShown.current.x) * Math.sin(yaw.current) +
            (node.position.z - lastShown.current.z) * Math.cos(yaw.current)) /
          moving
        : 0;
    const free = !mount && (travelled.segment?.motion === "run" || (pose.clip === "brake" && !pose.seated));
    inertia.current = stepInertia(inertia.current, free ? along : 0, yaw.current, moving, free && !pose.hidden);
    if (body.current) {
      // Standing still it breathes and shifts its weight now and then, each figure on its own rhythm.
      const still = pose.clip === "idle" && travelled.settled ? 1 : 0;
      stillness.current += (still - stillness.current) * Math.min(1, delta * 2);
      const shape = bodyPose({
        now,
        own: idleSeed(player.id),
        yaw: yaw.current,
        hop: pose.hop,
        through: pose.through,
        spin: pose.spin,
        sunk: pose.sunk,
        lunge: pose.lunge,
        reel: inJaws ? 0 : pose.reel,
        flinch,
        inertia: inertia.current,
        stillness: stillness.current,
      });
      const [x, y, z] = gulping.offset;
      body.current.position.set(shape.position[0] + x, shape.position[1] + y, shape.position[2] + z);
      if (mount) body.current.position.add(mount.offset);
      body.current.rotation.order = "YXZ";
      body.current.rotation.set(shape.rotation[0] + gulping.pitch, shape.rotation[1], shape.rotation[2]);
      body.current.scale.set(...shape.scale).multiplyScalar(Math.max(1e-3, gulping.through));
    }

    // Last frame's matrices: a frame behind is fine for the cast overlay reading it once.
    projected.set(0, CHEST_HEIGHT, 0).applyMatrix4(node.matrixWorld).project(state.camera);
    const seen = shown.current > 0.5 && node.parent?.visible !== false;
    if (seen && ndcToCss(projected, state.size.width, state.size.height, onScreen.current)) {
      tokenScreen.set(player.id, onScreen.current);
    } else tokenScreen.delete(player.id);
  });

  const token: TokenFx = {
    ...signals,
    player,
    character,
    color,
    charred: fallen && !character?.fallenModel,
    wandTip,
    live: { seated, bladesOut, crackling, charged, propHeld, wandOut, acting, stride, shown },
    hopBurst,
    shoveAt,
    landing,
    hasShoveClip,
  };
  const characterId = characterIdFor(player.id);
  const look = characterId && lookOf(characterId, player.look, fallen);
  const model = character && (fallen && character.fallenModel ? character.fallenModel : character.model);

  return (
    <group ref={group}>
      <group ref={effects} scale={EFFECT_SCALE}>
        {nameTag && (
          <NameTag
            text={nameTag.text}
            color={color}
            team={teamColor}
            active={isActive}
            y={TAG_HEIGHT}
            stack={nameTag.seat}
            group={nameTag.group}
          />
        )}
        <TokenEffects effects={TOKEN_EFFECTS.aura} token={token} />
      </group>
      <TokenEffects effects={TOKEN_EFFECTS.ground} token={token} />
      <GroundMark ref={ring} color={color} teamColor={teamColor} active={isActive} />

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
              look={look}
              speed={animationSpeed}
              flash={flash}
            >
              {(figure) => (
                <>
                  <FigureJoints id={player.id} figure={figure} />
                  <CaughtLeg id={player.id} figure={figure} />
                  <FigureShadow figure={figure} />
                  {TOKEN_EFFECTS.figure.map((Effect, index) => (
                    <Suspense key={index} fallback={null}>
                      <Effect token={token} figure={figure} />
                    </Suspense>
                  ))}
                </>
              )}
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
              crowd={chairScale}
            />
          </Suspense>
        )}
      </group>
    </group>
  );
}
