"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { characterIdFor, type RosterEntry } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useFullscreen } from "@/lib/useFullscreen";
import { cn } from "@/lib/utils";
import { winnerNames } from "@/features/shared/teams";
import { isLargeBoard, type BoardPreset } from "@/features/shared/presets/boards";
import type { MapId } from "@/features/shared/presets/maps";
import type { Emote } from "@/game/application/party";
import type { Board, PlayerId } from "@/game/domain/types";
import { sharesSecrets } from "@/game/domain/core/teams";
import { withRifts } from "@/game/domain/characters/zarek/rifts";
import { activePlayerOf, handsOff, viewerControls, withFx, type MatchView } from "../../model/matchView";
import type { MatchStore } from "../../model/matchStore";
import { maskView, secretSeer, vanished } from "../../model/matchView/secrecy";
import type { GameAudio } from "../../hooks/useGameAudio";
import { CastOverlay } from "../cards/CastOverlay";
import { DrawOverlay } from "../cards/DrawOverlay";
import { FusionOverlay } from "../cards/FusionOverlay";
import { BoardSpells } from "../hud/BoardSpells";
import { DicePanel } from "../hud/DicePanel";
import { EffectBanner } from "../hud/EffectBanner";
import { EmotePicker } from "../hud/EmotePicker";
import { ErrorToast } from "../hud/ErrorToast";
import { HourglassPanel, PauseOverlay } from "../hud/Hourglass";
import { LoadingCurtain } from "../hud/LoadingCurtain";
import { PlayersPanel } from "../hud/PlayersPanel";
import { BattleLog } from "../hud/BattleLog";
import { TilePicking } from "../hud/TilePicking";
import { CameraControls } from "./CameraControls";
import { EndOfMatch } from "./EndOfMatch";
import { firstFrameFiles } from "./characterAssets";
import { HandColumn } from "./HandColumn";
import { HandTabs } from "./HandTabs";
import { MatchTitleBar, type GiveUp } from "./MatchTitleBar";
import { PendingPrompts } from "./PendingPrompts";
import { useAbilityUse } from "./useAbilityUse";
import { useCameraChoice } from "./useCameraChoice";
import { useMatchClock } from "./useMatchClock";
import { useSceneCurtain } from "./useSceneCurtain";
import { usePlaybackPace } from "./usePlaybackPace";
import { SkipButton } from "./SkipButton";
import { PlaybackRate } from "./PlaybackRate";

const BoardScene = dynamic(() => import("../../scene/BoardScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-zinc-500">Carregando arena…</div>,
});

/** With gestures switched off, nobody's show. */
const NO_EMOTES = { emotes: {} };

export interface MatchTableProps {
  preset: BoardPreset;
  mapId: MapId;
  roster: readonly RosterEntry[];
  hourglass: boolean;
  audio: GameAudio;
  store: MatchStore;
  view: MatchView;
  /** The board without the Void's rifts, as the snapshot brought it. */
  plainBoard: Board;
  /** "Jogar de novo" when this screen restarts the match itself (the party TV hosts it), null when it may not. */
  onRestart?: (() => void) | null;
  /** What leaving does to the match, asked while it runs; null lets go at once (a replay). */
  leaveNote: string | null;
  /** Resigning, where this screen's player may. */
  giveUp?: GiveUp | null;
  /** Online nobody can stop the others' clock. */
  canPause?: boolean;
  /** Sends this player's gesture to the others (the server shows it back); left out, it shows here at once. */
  onEmote?: (emote: Emote, playerId: PlayerId) => void;
  /** "Assistir replay" on the end-of-match screen, when this screen can replay the match. */
  /** Out of an online room; without it the way out is the menu. */
  onLeave?: () => void;
  onReplay?: () => void;
  /** Called once the scene has loaded and the curtain lifts (the computer players wait for it). */
  onReady?: () => void;
  /** Extra classes for the screen (the party TV scales its HUD up). */
  className?: string;
  /** Overlays drawn above the HUD (the party TV's turn and presence notes). */
  children?: ReactNode;
}

/** The match on screen for any store: hot-seat, a pinned seat or a spectator (see viewerControls). */
export function MatchTable({
  store,
  view,
  plainBoard,
  preset,
  mapId,
  roster,
  hourglass,
  audio,
  onRestart = store.spectator ? null : store.restart,
  leaveNote,
  giveUp = null,
  canPause = true,
  onEmote,
  onReplay,
  onLeave,
  onReady: onSceneReady,
  className,
  children,
}: MatchTableProps) {
  const quality = usePreference(preferences.effectsQuality);
  const { doubleSpeed, toggleSpeed } = usePlaybackPace(store);
  const rate = view.isAnimating ? store.playbackRate : 1;
  const { sounds, setOpenFires } = audio;
  useEffect(() => setOpenFires(mapId !== "island"), [setOpenFires, mapId]);
  const [covered, setCovered] = useState(false);
  const { fullscreen, toggle: toggleFullscreen } = useFullscreen();
  const canFollow = isLargeBoard(preset);
  const { framing, pickFraming, freeLook, onFreeLook, follow } = useCameraChoice(view.activePlayerId);
  const models = useMemo(() => [...new Set(roster.flatMap(({ character }) => firstFrameFiles(character)))], [roster]);
  const { ready, onReady, tips } = useSceneCurtain(view.players, audio, onSceneReady);
  const nameOf = (id: string | null) => view.players.find((player) => player.id === id)?.name ?? null;
  const activePlayer = activePlayerOf(view);
  const controls = viewerControls(view, store.pinnedSeats, store.spectator, store.computerSeats);
  const viewer = view.players.find((player) => player.id === controls.viewerId);
  // Friends sharing the screen read each other's hands, until the match moves on to the next of them.
  const moment = `${view.turnCount}:${view.activePlayerId}:${controls.viewerId}`;
  const [peek, setPeek] = useState<{ id: PlayerId; moment: string } | null>(null);
  const partners = view.players.filter(
    ({ id }) => store.pinnedSeats.includes(id) && sharesSecrets(view.players, controls.viewerId, id),
  );
  const peeked =
    peek?.moment === moment && peek.id !== controls.viewerId ? partners.find(({ id }) => id === peek.id) : undefined;
  // What this screen may see of an unseen Shadow Warden (see model/matchView/secrecy.ts).
  const seer = secretSeer(controls.viewerId, view.players, store.computerSeats, store.spectator);
  const emotesOn = usePreference(preferences.matchEmotes);
  const masked = maskView(view, seer);
  const shown = emotesOn ? masked : withFx(masked, NO_EMOTES);
  const figure = viewer && characterIdFor(viewer.id);
  const hiddenIds = vanished(view, seer);
  // The path as it stands, with the rifts Zarek's Void opened (the store's board is the plain one).
  const board = useMemo(() => withRifts(plainBoard, view.rifts), [plainBoard, view.rifts]);
  const {
    choosing,
    AbilityPicker,
    abilityCtx,
    activateAbility,
    releaseVoidItem,
    fireStolen,
    floodAtWill,
    danceGrandBall,
    canFire,
    placement,
    picking,
    picked,
    undoPick,
    stopPlacing,
  } = useAbilityUse(store, view, controls, board, activePlayer);
  const { sand, clockRunning, pausedBy, pausesLeft, pause, resume } = useMatchClock(
    store,
    view,
    controls,
    hourglass,
    ready,
  );

  // A pinned seat sees no sand on someone else's turn: only the active screen counts down.
  const hourglassPanel = hourglass && view.winnerId === null && controls.ownsTurn && (
    <HourglassPanel
      sand={sand}
      running={clockRunning}
      pausesLeft={pausesLeft(view.activePlayerId)}
      onPause={canPause ? pause : null}
    />
  );

  return (
    <main className={cn("relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none", className)}>
      <div className="absolute inset-0">
        <BoardScene
          board={plainBoard}
          columns={preset.columns}
          mapId={mapId}
          view={shown}
          seerId={seer}
          hiddenIds={hiddenIds}
          cameraFraming={canFollow ? framing : "board"}
          onDiceImpact={sounds.diceLand}
          onFootfall={sounds.step}
          quality={quality}
          viewerId={controls.viewerId}
          models={models}
          onReady={onReady}
          freeLook={freeLook}
          onFreeLook={onFreeLook}
          picking={picking}
          timeScale={rate}
          covered={covered}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
        <header className="hud-scroll flex max-h-[calc(100%-5.5rem)] min-h-0 flex-col items-start gap-3 overflow-y-auto">
          <MatchTitleBar
            preset={preset}
            leaveNote={view.winnerId === null ? leaveNote : null}
            giveUp={view.winnerId === null ? giveUp : null}
            audio={audio}
            fullscreen={fullscreen}
            toggleFullscreen={toggleFullscreen}
            doubleSpeed={doubleSpeed}
            toggleSpeed={toggleSpeed}
          />
          {hourglassPanel && <div className="max-sm:hidden">{hourglassPanel}</div>}
          {/* Beside the board on the left, so the right column stays free for the hand. */}
          {view.players.length > 1 && (
            <div className="pointer-events-auto max-sm:hidden">
              <PlayersPanel
                players={shown.players}
                activePlayerId={view.activePlayerId}
                viewerId={controls.viewerId}
                board={board}
                inversion={view.inversion}
                beasts={view.beasts}
              />
            </div>
          )}
          <div className="pointer-events-auto max-sm:hidden">
            <BattleLog log={shown.log} players={view.players} board={board} />
          </div>
        </header>

        <BoardSpells players={view.players} activePlayerId={view.activePlayerId} inversion={view.inversion} />

        <div className="absolute inset-x-0 top-24 flex justify-center px-4 sm:top-6">
          <ErrorToast error={view.error} />
        </div>

        {/* Pinned a third of the way down, clear of the dice panel: in the flow, the tall players panel pushed it to the bottom. */}
        {/* Wide screens have room above the figure's head, where it leaves the gesture in sight. */}
        <div className="absolute inset-x-0 top-[30%] z-30 flex lg:top-[15%] justify-center px-4">
          <PlaybackRate rate={rate}>
            <EffectBanner
              effect={shown.effect}
              winnerName={view.winnerId && winnerNames(view.players, view.winnerId)}
              nameOf={nameOf}
            />
          </PlaybackRate>
        </div>

        <HandColumn
          store={store}
          view={view}
          controls={peeked ? handsOff(controls) : controls}
          board={board}
          player={peeked ?? viewer}
          onActivateAbility={activateAbility}
          onReleaseVoidItem={releaseVoidItem}
          onUseStolen={fireStolen}
          onFlood={floodAtWill}
          onDance={danceGrandBall}
          tabs={
            <HandTabs
              players={partners}
              shownId={(peeked ?? viewer)?.id ?? null}
              onShow={(id) => setPeek({ id, moment })}
            />
          }
        />

        {/* Pinned to the bottom, so a tall left column (eight players and the log) never pushes the roll off screen. */}
        <footer className="absolute inset-x-4 bottom-4 flex items-end justify-center sm:inset-x-6 sm:bottom-6">
          <CameraControls
            canFollow={canFollow}
            framing={framing}
            freeLook={freeLook}
            onPickFraming={pickFraming}
            onFollow={follow}
          >
            {emotesOn && viewer && figure && view.winnerId === null && (
              <EmotePicker
                characterId={figure}
                onEmote={(emote) => (onEmote ? onEmote(emote, viewer.id) : store.showEmote(viewer.id, emote))}
              />
            )}
            {/* On a phone the hand covers the top left corner, so the sand sits by the die. */}
            {hourglassPanel && <div className="sm:hidden">{hourglassPanel}</div>}
          </CameraControls>
          <div className="pointer-events-auto relative w-full max-w-sm">
            {store.canSkip && <SkipButton onSkip={store.skipAnimation} />}
            {/* Once it's won, the podium's own buttons take its place (see EndOfMatch). */}
            {view.winnerId === null && (
              <DicePanel
                activePlayerName={nameOf(view.activePlayerId) ?? ""}
                waitingName={nameOf(controls.waitingFor)}
                lastRoll={view.lastRoll}
                isRolling={view.isRolling}
                isAnimating={view.isAnimating}
                onRoll={store.rollDice}
              />
            )}
          </div>
        </footer>
      </div>

      {view.winnerId !== null && !view.isAnimating && (
        <EndOfMatch
          key={view.winnerId}
          board={board}
          stats={view.stats}
          players={view.players}
          winnerId={view.winnerId}
          onCover={setCovered}
          onRestart={onRestart ?? undefined}
          onReplay={onReplay}
          onLeave={onLeave}
        />
      )}
      <PlaybackRate rate={rate}>
        <CastOverlay cast={shown.fx.cast} rate={rate} />
        <DrawOverlay drawing={shown.fx.drawing} />
        <FusionOverlay fusing={view.fx.fusing} />
      </PlaybackRate>
      {choosing && abilityCtx && canFire && AbilityPicker && <AbilityPicker ctx={abilityCtx} />}
      {placement && (
        <TilePicking
          title={placement.title}
          tone={placement.tone}
          steps={placement.steps}
          picked={picked}
          short={placement.tiles.length < placement.steps.length}
          confirmLabel={placement.confirmLabel}
          onUndo={undoPick}
          onCancel={stopPlacing}
          onConfirm={() => {
            placement.send(store, picked);
            stopPlacing();
          }}
        />
      )}
      <PendingPrompts store={store} view={view} controls={controls} nameOf={nameOf} />
      {children}
      <LoadingCurtain ready={ready} tips={tips} />
      {pausedBy !== null && (
        <PauseOverlay name={nameOf(pausedBy) ?? ""} pausesLeft={pausesLeft(pausedBy)} onResume={resume} />
      )}
    </main>
  );
}
