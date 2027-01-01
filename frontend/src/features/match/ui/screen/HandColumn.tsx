import type { ReactNode } from "react";
import { inHeaven } from "@/game/domain/board/blessings";
import type { Board, Player } from "@/game/domain/types";
import type { CardChoice } from "@/game/domain/cards/choice";
import type { MatchStore } from "../../model/matchStore";
import { cardTable, cardsLeftThisTurn, type MatchView, type ViewerControls } from "../../model/matchView";
import { CardHand } from "../cards/CardHand";
import { AbilityMeter } from "../hud/AbilityMeter";
import { BlessingBadges } from "../hud/BlessingBadges";
import { WolfFeeding } from "../hud/WolfFeeding";
import { VoidHold } from "../hud/VoidHold";
import { StolenFaces } from "../hud/StolenFaces";
import { InkWell } from "../hud/InkWell";
import { CelestialEcho } from "../hud/CelestialEcho";
import { SunkenKingdom } from "../hud/SunkenKingdom";
import { CorruptedTray } from "../hud/CorruptedTray";
import { SpywareView } from "../hud/SpywareView";

interface HandColumnProps {
  store: MatchStore;
  view: MatchView;
  controls: ViewerControls;
  board: Board;
  /** The viewer: the active player in hot-seat, the pinned seat's player online. */
  player: Player | undefined;
  onActivateAbility: () => void;
  onReleaseVoidItem: (release: number, doubled: boolean) => void;
  onUseStolen: (slot: number, fuse: boolean) => void;
  onFlood: () => void;
  /** The Grand Ball, its other picks made: its dance is picked on the board. */
  onDance: (cardUid: string, choice: CardChoice) => void;
  /** Whose hand to show, when friends share the screen. */
  tabs?: ReactNode;
}

/** The hand and its meters, in a column on the right. */
export function HandColumn({
  store,
  view,
  controls,
  board,
  player,
  onActivateAbility,
  onReleaseVoidItem,
  onUseStolen,
  onFlood,
  onDance,
  tabs,
}: HandColumnProps) {
  return (
    <div className="absolute top-4 right-4 flex flex-col items-end gap-4 sm:top-6 sm:right-6">
      {player && view.winnerId === null && (
        <div className="pointer-events-auto max-sm:mt-[3.75rem]">
          {tabs}
          <CardHand
            key={player.id}
            table={cardTable(view, board)}
            player={player}
            // Who each card can be aimed at (see cardTargets); a protected one turns it away.
            players={view.players}
            canPlay={controls.canPlayCard}
            cardsLeft={cardsLeftThisTurn(view)}
            lastDrawnUid={view.lastDrawnUid}
            onPlay={store.playCard}
            onDance={onDance}
            onFuse={controls.canRoll ? store.fuseCards : null}
            onSacrifice={controls.canRoll ? store.sacrificeEnergy : null}
            onBreakScroll={controls.canRoll ? store.breakScroll : null}
            gift={controls.canRoll ? { used: view.cardGivenThisTurn, onGive: store.giveCard } : null}
            status={
              <>
                <AbilityMeter
                  player={player}
                  inUse={controls.ownsTurn && view.abilityInUse !== null && view.abilityInUse === player.ability}
                  onActivate={onActivateAbility}
                  canActivate={controls.canActivateAbility}
                  reach={{ board, players: view.players, beasts: view.beasts, souls: view.souls }}
                />
                <WolfFeeding
                  player={player}
                  players={view.players}
                  beasts={view.beasts}
                  canAct={controls.canRoll}
                  onFeed={store.feedBeast}
                />
                <VoidHold player={player} canAct={controls.canRoll} onRelease={onReleaseVoidItem} />
                <StolenFaces player={player} canAct={controls.canRoll} onUse={onUseStolen} />
                <InkWell
                  player={player}
                  players={view.players}
                  canAct={controls.canRoll}
                  onWrite={store.writeProphecy}
                />
                <CelestialEcho player={player} canAct={controls.canRoll} onEcho={store.echoBlessing} />
                <SunkenKingdom
                  player={player}
                  floodedTiles={view.floodedTiles}
                  canAct={controls.canRoll}
                  onFlood={onFlood}
                />
                <CorruptedTray player={player} canAct={controls.canRoll} onPurge={store.purgeCorrupted} />
                <SpywareView player={player} players={view.players} />
                <BlessingBadges player={player} waiting={inHeaven(board, player.position)} />
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
