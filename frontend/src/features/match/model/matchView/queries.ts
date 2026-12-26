import { abilityBlocker } from "@/game/domain/abilities/blocker";
import { cardsPerTurn } from "@/game/domain/abilities/basic";
import type { CardTable } from "@/game/domain/cards/blocker";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import type { Board, Player } from "@/game/domain/types";
import type { MatchView } from "./view";

export function canRoll(view: MatchView): boolean {
  return (
    !view.isAnimating &&
    view.winnerId === null &&
    view.pendingDiscard === null &&
    view.pendingWard === null &&
    view.pendingGrace === null &&
    view.pendingRaid === null &&
    view.pendingBluff === null &&
    view.pendingOmen === null
  );
}

export function activePlayerOf(view: MatchView): Player | undefined {
  return view.players.find((player) => player.id === view.activePlayerId);
}

/** One, or two with Double Cast. */
export function cardsLeftThisTurn(view: MatchView): number {
  return Math.max(0, cardsPerTurn(view.abilityInUse) - view.cardsPlayedThisTurn);
}

export function canActivateAbility(view: MatchView): boolean {
  const player = activePlayerOf(view);
  return canRoll(view) && player !== undefined && abilityBlocker(player) === null;
}

/** Energy, choices and the cards left this turn are checked per card: a free one is never counted. */
export function canPlayCard(view: MatchView): boolean {
  return canRoll(view);
}

/** What the hand's card blockers read from the view; `board` comes in already resolved by the caller. */
export function cardTable(view: MatchView, board: Board): CardTable {
  return {
    board,
    blackFlames: view.blackFlames,
    winter: view.winter,
    destroyedTraps: view.destroyedTraps,
    pinnedTraps: view.pinnedTraps,
    enchantedTiles: view.enchantedTiles,
    scarletFlames: view.scarletFlames,
    players: view.players,
    elementals: view.elementals,
    floodedTiles: view.floodedTiles,
    bonusTurn: view.bonusTurn,
    beasts: view.beasts,
  };
}

/** The beast Morwen's figure is replaced by right now: while Metamorphosis carries her, or clung on as a spider. */
export function beastShape(view: MatchView, player: Player): BeastKind | null {
  if (view.fx.shift?.playerId === player.id) return view.fx.shift.form;
  return player.morwen.cling ? "spider" : null;
}
