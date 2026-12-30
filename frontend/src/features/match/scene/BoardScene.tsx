"use client";

import { PerformanceMonitor, Preload } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Vector3 } from "three";
import { getTile } from "@/game/domain/board/board";
import { withRifts } from "@/game/domain/characters/zarek/rifts";
import type { Board, PlayerId } from "@/game/domain/types";
import { characterIdFor } from "@/features/characters";
import type { EffectsQuality } from "@/features/shared/config";
import type { MatchView } from "../model/matchView";
import { createBoardLayout, withRiftPositions } from "@/features/shared/board/boardLayout";
import { boardScaleFor, CameraRig, type CameraFraming } from "./camera/CameraRig";
import { cameraSpotlight, fireChase, voidChase } from "./camera/cameraCues";
import { diceLanding, dieRoll, focusFigureId, focusPoint, focusTile, realmAt } from "./camera/cameraFocus";
import { DiceThrow } from "./board/DiceThrow";
import { islandFooting, islandShape } from "./environment/island/terrain";
import { DRY } from "./environment/shared/footing";
import { BOARD_EFFECTS, OVERLAY_EFFECTS, type BoardFx } from "./effects";
import { ArenaEnvironment, HORIZON_COLOR } from "./environment/ArenaEnvironment";
import type { MapId } from "@/features/shared/presets/maps";
import type { BoardPicking } from "./board/pickCursor";
import { PerfMeter } from "./PerfMeter";
import { PostEffects } from "./PostEffects";
import { Footprints } from "./token/Footprints";
import { firstStep, judgeQuality, QUALITY_STEPS, type QualityState } from "./quality";
import { RealmAtmosphere } from "./realm/RealmAtmosphere";
import { SceneWarmup } from "./SceneWarmup";
import { openTrackPortals, reachableTiles } from "./board/boardState";
import { WindDriver } from "./environment/shared/wind";
import { AmongTreesContext, LowDetailContext } from "./environment/shared/detail";
import { SceneLights } from "./SceneLights";
import { DARK_EFFECTS } from "./environment/world/lampFlicker";
import { effectKey } from "./vfx/effectKey";
import { WorldWeather } from "./environment/world/WorldWeather";
import { HealingParticles } from "./vfx/healing";
import { watchContext } from "./watchContext";
import { reportNanGeometry } from "@/features/shared/three/nanGeometryReport";
import { Ktx2Support } from "@/features/shared/three/ktx2";
import { BoardTiles } from "./board/BoardTiles";
import { EffectLayer } from "./effects/EffectLayer";
import { PlayerTokens } from "./token/PlayerTokens";
import { strongestHit } from "./token/tokenSignals";
import { SceneClock } from "./SceneClock";
import { SceneCurtain } from "./SceneCurtain";
import { useReducedMotion } from "@/lib/useReducedMotion";

reportNanGeometry();

/** Grace after warmup before slow frames step the quality down: late texture uploads still land in this window. */
const JUDGE_AFTER_MS = 5000;

interface BoardSceneProps {
  board: Board;
  columns: number;
  /** The world around the trail (see maps.ts). */
  mapId: MapId;
  view: MatchView;
  /** How the camera frames the play (following the action matters on boards too big to frame whole). */
  cameraFraming: CameraFraming;
  /** Strength is 1 for the first impact and smaller after. */
  onDiceImpact: (strength: number) => void;
  /** A running figure's foot landing: the footstep sound plays on it, in step with the run clip. */
  onFootfall: () => void;
  /** "low" also renders at 1× pixel density. */
  quality: EffectsQuality;
  /** Sees what their own seals are; null shows no secrets. */
  viewerId: PlayerId | null;
  /** Whose hidden things this screen shows (an unseen Warden himself, his clone and traps): see secrecy.ts. */
  seerId: PlayerId | null;
  /** Unseen Wardens with no clone in their place: drawn nowhere on this screen. */
  hiddenIds: ReadonlySet<PlayerId>;
  /** The scene waits for every one of these models before it shows. */
  models: readonly string[];
  /** Everything has loaded and been compiled on the GPU. */
  onReady: () => void;
  /** The camera follows nobody (see CameraRig). */
  freeLook: boolean;
  /** Tiles being picked for an ability, right on the board (see TilePicking). */
  picking: BoardPicking | null;
  onFreeLook: () => void;
  /** How many times faster than normal the playback runs now (see MatchStore.playbackRate). */
  timeScale: number;
  /** Something covers the whole board (the podium): nothing in it is drawn meanwhile. */
  covered: boolean;
}

export default function BoardScene({
  board: plainBoard,
  columns,
  mapId,
  view,
  cameraFraming,
  onDiceImpact,
  onFootfall,
  quality,
  viewerId,
  seerId,
  hiddenIds,
  models,
  onReady,
  freeLook,
  onFreeLook,
  picking,
  timeScale,
  covered,
}: BoardSceneProps) {
  const roadLayout = useMemo(() => createBoardLayout(plainBoard, columns), [plainBoard, columns]);
  // The path as it stands, with the rifts Zarek's Void opened linked in beside the road.
  const board = useMemo(() => withRifts(plainBoard, view.rifts), [plainBoard, view.rifts]);
  const layout = useMemo(() => withRiftPositions(roadLayout, board), [roadLayout, board]);
  const footing = useMemo(
    () => (mapId === "island" ? islandFooting(islandShape(roadLayout.trail)) : DRY),
    [mapId, roadLayout],
  );
  const playerIds = view.players.map((player) => player.id).join(",");
  // Who plays, as a stable list: the island's landmarks follow it.
  const characters = useMemo(
    () =>
      playerIds
        .split(",")
        .map(characterIdFor)
        .filter((id) => id !== null),
    [playerIds],
  );
  const wandTips = useMemo(() => new Map(playerIds.split(",").map((id) => [id, new Vector3()])), [playerIds]);
  // Only where someone has stopped: a tile walked over on the way (spikes, a chest) stays as it was.
  const passing = (player: (typeof view.players)[number]) =>
    view.walkEnd?.playerId === player.id && view.walkEnd.tile !== player.position;
  const occupiedTiles = new Set(
    view.players.filter((player) => !passing(player) && !player.voidBound).map((player) => player.position),
  );
  const scale = boardScaleFor(layout);
  const shadowExtent = Math.max(layout.width, layout.depth) / 2 + 3;
  const highlighted = new Set(view.effect ? [view.effect.from, view.effect.to] : []);
  const reachable = reachableTiles(view, board);
  const openTracks = openTrackPortals(view, board);
  const fx: BoardFx = {
    view,
    board,
    layout,
    footing,
    viewerId,
    wandTips,
    // Spells on a realm's tiles go with its track: gone while it's sunk away.
    shown: (tile) => {
      const portal = getTile(board, tile).track?.portal;
      return portal === undefined || openTracks.has(portal);
    },
  };
  const focusRealm = realmAt(board, focusTile(view));

  // Slow frames (a hot laptop GPU, a weak phone) step the rendering down a rung at a time; room to spare steps it back.
  const [{ step }, setLadder] = useState<QualityState>(() => ({ step: firstStep(quality), failures: [] }));
  // Loading, warmup and the first frames after it crawl by nature: judged then, the match starts on the cheapest rung.
  const [warmed, setWarmed] = useState(false);
  const [judging, setJudging] = useState(false);
  const onWarmed = useCallback(() => {
    setWarmed(true);
    onReady();
  }, [onReady]);
  useEffect(() => {
    if (!warmed) return;
    const timer = setTimeout(() => setJudging(true), JUDGE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [warmed]);
  const rung = QUALITY_STEPS[Math.max(step, firstStep(quality))] ?? QUALITY_STEPS[0]!;
  const sparse = quality === "low" || rung.sparseScenery;
  const reducedMotion = useReducedMotion();
  // Knocks shake less on the cheap rungs (a jittery low frame rate reads as stutter) and not at all under reduced motion.
  const shakeScale = reducedMotion ? 0 : sparse ? 0.5 : 1;

  // Antialiasing happens in the effect composer (multisampling), not on the canvas.
  return (
    <Canvas
      shadows="percentage"
      // Capped at 1.5×: at 2× a big screen renders ~4× the pixels for little visible gain, and the GPU overheats.
      dpr={rung.dpr}
      camera={{ fov: 40 }}
      // Asks a laptop with two GPUs for the dedicated one (the browser may still choose otherwise).
      gl={{ antialias: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        watchContext(gl.domElement);
        // Dev only: lets the console read gl.info (geometries, textures, programs) while hunting slowdowns.
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __battleDiceGl: gl });
        // Hell's Drag's hand is cut at the floor as it comes out of it (see HellHand).
        gl.localClippingEnabled = true;
      }}
    >
      <SceneClock
        rate={timeScale}
        held={view.fx.held !== null}
        hit={strongestHit(view)}
        hitStops={!reducedMotion && !sparse}
      />
      <SceneCurtain covered={covered} />
      <color attach="background" args={[HORIZON_COLOR]} />
      {/* Closer in than a clear night: the far shore and the sea sink into the murk. */}
      <fog attach="fog" args={[HORIZON_COLOR, 26 * scale, 78 * scale]} />

      {/* Nothing shows until every model has loaded; then it's all compiled before the match starts. */}
      <Ktx2Support />
      <Suspense fallback={null}>
        <AmongTreesContext value={mapId === "island"}>
          <RealmAtmosphere realm={focusRealm}>
            <SceneLights scale={scale} shadowExtent={shadowExtent} shadowSoftness={rung.shadowSoftness} />
            <WorldWeather
              outdoor={mapId !== "dungeon"}
              low={sparse}
              darkCue={view.effect && DARK_EFFECTS.has(view.effect.kind) ? effectKey(view.effect) : null}
            />

            <WindDriver />
            <Footprints />
            <LowDetailContext value={sparse}>
              <ArenaEnvironment layout={roadLayout} scale={scale} mapId={mapId} characters={characters} />
            </LowDetailContext>
            {/* Pools of particles in world space, fed by emitters on the tokens. */}
            <HealingParticles />
            <BoardTiles
              board={board}
              layout={layout}
              view={view}
              mapId={mapId}
              picking={picking}
              highlighted={highlighted}
              reachable={reachable}
              occupied={occupiedTiles}
              openTracks={openTracks}
            />
            <EffectLayer effects={BOARD_EFFECTS} fx={fx} />
            <PlayerTokens
              view={view}
              board={board}
              layout={layout}
              seerId={seerId}
              hiddenIds={hiddenIds}
              wandTips={wandTips}
              onFootfall={onFootfall}
            />
            <EffectLayer effects={OVERLAY_EFFECTS} fx={fx} />

            {[0, 1].map((index) => (
              <DiceThrow
                key={`die${index}`}
                roll={dieRoll(view, index)}
                landing={diceLanding(view, board, layout, index)}
                onImpact={onDiceImpact}
                realm={focusRealm}
              />
            ))}

            <CameraRig
              layout={layout}
              // Picking a dancer's tile, the camera goes to that dancer.
              focus={picking?.focus !== undefined ? layout.position(picking.focus) : focusPoint(view, layout)}
              focusFigure={picking?.focus !== undefined ? null : focusFigureId(view)}
              // A realm track is off the board: framing the whole board would lose the player.
              framing={cameraFraming === "board" && focusRealm !== null ? "close" : cameraFraming}
              effect={view.effect}
              celebrating={view.winnerId !== null}
              cast={view.fx.cast}
              free={freeLook}
              onFreeLook={onFreeLook}
              spotlight={cameraSpotlight(view, board, layout)}
              chase={voidChase(view) ?? fireChase(view)}
              quick={view.fx.glance !== null}
              shakeScale={shakeScale}
              held={view.fx.held !== null && !reducedMotion}
            />
          </RealmAtmosphere>
        </AmongTreesContext>
        <Preload all />
        <SceneWarmup models={models} onReady={onWarmed} />
      </Suspense>
      {judging && !covered && (
        <PerformanceMonitor
          onDecline={() => setLadder((current) => judgeQuality(current, "slow", quality))}
          onIncline={() => setLadder((current) => judgeQuality(current, "fast", quality))}
        />
      )}
      <PostEffects step={rung} scale={scale} />
      <PerfMeter quality={`degrau ${step} de ${QUALITY_STEPS.length - 1}`} />
    </Canvas>
  );
}
