import { useMemo, useState, useSyncExternalStore } from "react";
import { EndGamePanel } from "@/features/match/ui/hud/EndGamePanel";
import { ChevronDown, LogOut } from "lucide-react";
import { inHeaven } from "@/game/domain/board/blessings";
import { withRifts } from "@/game/domain/characters/zarek/rifts";
import type { Board } from "@/game/domain/types";
import { victoryLine } from "@/features/shared/teams";
import { ConfirmLeave, LEAVE_ACTION } from "@/features/shared/ui/ConfirmLeave";
import { cn } from "@/lib/utils";
import { characterFor, playerColor } from "@/features/characters";
import { teamLook } from "@/features/shared/teams";
import type { MatchStore } from "@/features/match/model/matchStore";
import {
  activePlayerOf,
  cardTable,
  cardsLeftThisTurn,
  viewerControls,
  type MatchView,
} from "@/features/match/model/matchView";
import { EnergyMeter } from "@/features/match/ui/cards/EnergyMeter";
import { AbilityMeter } from "@/features/match/ui/hud/AbilityMeter";
import { BlessingBadges } from "@/features/match/ui/hud/BlessingBadges";
import { ErrorToast } from "@/features/match/ui/hud/ErrorToast";
import { PlayersPanel } from "@/features/match/ui/hud/PlayersPanel";
import { CorruptedTray } from "@/features/match/ui/hud/CorruptedTray";
import { WolfFeeding } from "@/features/match/ui/hud/WolfFeeding";
import { VoidHold } from "@/features/match/ui/hud/VoidHold";
import { StolenFaces } from "@/features/match/ui/hud/StolenFaces";
import { InkWell } from "@/features/match/ui/hud/InkWell";
import { CelestialEcho } from "@/features/match/ui/hud/CelestialEcho";
import { SunkenKingdom } from "@/features/match/ui/hud/SunkenKingdom";
import { PendingPrompts } from "@/features/match/ui/screen/PendingPrompts";
import { useAbilityUse } from "@/features/match/ui/screen/useAbilityUse";
import { lastEvent } from "../model/lastEvent";
import { statusChips } from "../model/statusChips";
import { Avatar } from "./Avatar";
import { PhoneHand } from "./PhoneHand";
import { PhoneTilePicker } from "./PhoneTilePicker";
import { TurnPanel, useTurnBuzz } from "./PhoneTurnPanel";
import { PHONE, PHONE_PANEL } from "./phoneStyles";

interface PhoneMatchProps {
  store: MatchStore;
  room: string;
  onLeave: () => void;
}

/** The controller once seated: no board, just this player's side of the match. */
export function PhoneMatch({ store, room, onLeave }: PhoneMatchProps) {
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  if (!view || !store.board) {
    return (
      <main className={PHONE.screen}>
        <p className="m-auto text-sm tracking-widest text-zinc-200 uppercase">Entrando na sala {room}…</p>
      </main>
    );
  }
  return <PhoneTable store={store} view={view} plainBoard={store.board} room={room} onLeave={onLeave} />;
}

const CHIP_TONES = {
  good: "bg-emerald-500/15 text-emerald-200 ring-emerald-400/30",
  bad: "bg-red-500/15 text-red-200 ring-red-400/30",
  info: "bg-amber-400/15 text-amber-100 ring-amber-300/30",
} as const;

interface PhoneTableProps extends PhoneMatchProps {
  view: MatchView;
  plainBoard: Board;
}

function PhoneTable({ store, view, plainBoard, room, onLeave }: PhoneTableProps) {
  const [leaving, setLeaving] = useState(false);
  const controls = viewerControls(view, store.pinnedSeats);
  const me = view.players.find((player) => player.id === controls.viewerId);
  const board = useMemo(() => withRifts(plainBoard, view.rifts), [plainBoard, view.rifts]);
  const ability = useAbilityUse(store, view, controls, board, activePlayerOf(view));
  const [showTable, setShowTable] = useState(false);
  const nameOf = (id: string | null) => view.players.find((player) => player.id === id)?.name ?? null;
  const myMove = controls.waitingFor === null && view.winnerId === null;
  useTurnBuzz(myMove && !view.isAnimating, `${view.turnCount}:${view.pendingDiscard?.drawn.uid ?? ""}`);
  const event = lastEvent(view.log, view.players, board);
  const character = me ? characterFor(me.id) : null;
  const { placement, picking } = ability;

  if (!me) return null;
  const chips = statusChips(me, view.beasts);
  const team = teamLook(me.team);
  return (
    <main
      className={PHONE.screen}
      // The player's own colour washes the top of the screen.
      style={{ backgroundImage: `radial-gradient(100% 40% at 50% 0%, ${playerColor(me.id)}33, transparent 70%)` }}
    >
      <div className={cn(PHONE.column, "pb-8")}>
        <header className="flex items-center gap-3">
          <Avatar name={character?.name ?? me.name} color={playerColor(me.id)} className="size-12" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg leading-tight font-black">
              {me.name}
              {team && (
                <span className="ml-2 text-sm font-bold" style={{ color: team.color }}>
                  {team.name}
                </span>
              )}
            </p>
            <p className="truncate text-xs text-zinc-200">
              {character ? `${character.epithet} · ` : ""}casa {me.position} · sala{" "}
              <span className="font-mono font-bold tracking-widest">{room}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => (view.winnerId === null ? setLeaving(true) : onLeave())}
            aria-label="Sair da sala"
            className="grid size-11 place-items-center rounded-full bg-white/5 text-zinc-100 ring-1 ring-white/20 active:bg-white/15"
          >
            <LogOut className="size-5" />
          </button>
          {leaving && view.winnerId === null && (
            <ConfirmLeave
              note="Seu personagem fica sem ninguém no controle até alguém entrar de novo na sala."
              onStay={() => setLeaving(false)}
            >
              <button type="button" onClick={onLeave} className={LEAVE_ACTION}>
                Sair
              </button>
            </ConfirmLeave>
          )}
        </header>

        <section
          aria-label="Seu estado"
          className={cn(PHONE_PANEL, "flex flex-col gap-2 p-3")}
          style={{ boxShadow: `inset 0 1px 0 ${playerColor(me.id)}55, 0 0 24px ${playerColor(me.id)}22` }}
        >
          <EnergyMeter energy={me.energy} className="justify-between" bright />
          <AbilityMeter
            player={me}
            inUse={controls.ownsTurn && view.abilityInUse !== null && view.abilityInUse === me.ability}
            onActivate={ability.activateAbility}
            canActivate={controls.canActivateAbility}
            reach={{ board, players: view.players, beasts: view.beasts, souls: view.souls }}
          />
          <WolfFeeding
            player={me}
            players={view.players}
            beasts={view.beasts}
            canAct={controls.canRoll}
            onFeed={store.feedBeast}
          />
          <VoidHold player={me} canAct={controls.canRoll} onRelease={ability.releaseVoidItem} />
          <StolenFaces player={me} canAct={controls.canRoll} onUse={ability.fireStolen} />
          <InkWell player={me} players={view.players} canAct={controls.canRoll} onWrite={store.writeProphecy} />
          <CelestialEcho player={me} canAct={controls.canRoll} onEcho={store.echoBlessing} />
          <SunkenKingdom
            player={me}
            floodedTiles={view.floodedTiles}
            canAct={controls.canRoll}
            onFlood={ability.floodAtWill}
          />
          <BlessingBadges player={me} waiting={inHeaven(board, me.position)} />
          {chips.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <li
                  key={chip.label}
                  className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold ring-1", CHIP_TONES[chip.tone])}
                >
                  {chip.label}
                </li>
              ))}
            </ul>
          )}
        </section>

        <p
          key={event?.id ?? 0}
          aria-live="polite"
          className="animate-in fade-in min-h-10 rounded-xl border-l-2 border-amber-300/70 bg-white/[0.12] px-3 py-2 text-base text-white duration-300"
        >
          {event?.text ?? "A partida começou. Boa sorte!"}
        </p>

        <TurnPanel
          view={view}
          myMove={myMove}
          canRoll={controls.canRoll}
          waitingName={nameOf(controls.waitingFor)}
          victory={view.winnerId && victoryLine(view.players, view.winnerId)}
          onRoll={store.rollDice}
        />

        <div className="flex justify-center">
          <ErrorToast error={view.error} />
        </div>

        {view.winnerId === null && (
          <CorruptedTray player={me} canAct={controls.canRoll} onPurge={store.purgeCorrupted} />
        )}

        {view.winnerId === null && (
          <PhoneHand
            key={me.id}
            table={cardTable(view, board)}
            player={me}
            players={view.players}
            canPlay={controls.canPlayCard}
            cardsLeft={cardsLeftThisTurn(view)}
            lastDrawnUid={view.lastDrawnUid}
            onPlay={store.playCard}
            onDance={ability.danceGrandBall}
            onFuse={controls.canRoll ? store.fuseCards : null}
            onSacrifice={controls.canRoll ? store.sacrificeEnergy : null}
            onBreakScroll={controls.canRoll ? store.breakScroll : null}
            gift={controls.canRoll ? { used: view.cardGivenThisTurn, onGive: store.giveCard } : null}
          />
        )}

        {view.players.length > 1 && (
          <section aria-label="Mesa" className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowTable((open) => !open)}
              aria-expanded={showTable}
              className="flex h-11 items-center justify-between rounded-xl px-1 text-left"
            >
              <span className={PHONE.label}>Mesa · todos os jogadores</span>
              <ChevronDown className={cn("size-4 text-amber-200 transition-transform", !showTable && "-rotate-90")} />
            </button>
            {showTable && (
              <div className="[&>section]:w-full">
                <PlayersPanel
                  players={view.players}
                  activePlayerId={view.activePlayerId}
                  viewerId={controls.viewerId}
                  board={board}
                  inversion={view.inversion}
                  beasts={view.beasts}
                />
              </div>
            )}
          </section>
        )}
      </div>

      {ability.choosing && ability.abilityCtx && ability.canFire && ability.AbilityPicker && (
        <div className="fixed inset-0 z-40">
          <ability.AbilityPicker ctx={ability.abilityCtx} />
        </div>
      )}
      {placement && picking && (
        <PhoneTilePicker
          title={placement.title}
          tone={placement.tone}
          steps={placement.steps}
          tiles={picking.tiles}
          picked={ability.picked}
          short={placement.tiles.length < placement.steps.length}
          confirmLabel={placement.confirmLabel}
          board={board}
          view={view}
          viewerId={controls.viewerId}
          onPick={picking.onPick}
          onUndo={ability.undoPick}
          onCancel={ability.stopPlacing}
          onConfirm={() => {
            placement.send(store, ability.picked);
            ability.stopPlacing();
          }}
        />
      )}
      {/* The match prompts are modals over `absolute inset-0`: pinned to the viewport, cards shrunk to fit three across. */}
      <div className="pointer-events-none fixed inset-0 z-40 [&_ul.grid>li]:w-24 [&>*]:pointer-events-auto">
        <PendingPrompts store={store} view={view} controls={controls} nameOf={nameOf} />
      </div>
      {view.winnerId !== null && !view.isAnimating && (
        <EndGamePanel
          key={view.winnerId}
          stats={view.stats}
          players={view.players}
          winnerId={view.winnerId}
          colorOf={playerColor}
        />
      )}
    </main>
  );
}
