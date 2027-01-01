import { currentPlayer } from "@/game/domain/handlers/shared";
import { riftsOf } from "@/game/domain/characters/zarek/rifts";
import type { GameState } from "@/game/domain/types";
import { NO_FX } from "./fx";
import { emptyStats } from "@/game/domain/stats/matchStats";
import type { MatchView, SealView, SpecterView } from "./view";

export function createInitialView(state: GameState): MatchView {
  return {
    players: state.players,
    activePlayerId: currentPlayer(state).id,
    movingPlayerId: null,
    lastRoll: null,
    isRolling: false,
    roll: null,
    poweredPlayerId: null,
    effect: null,
    winnerId: state.winnerId,
    fx: NO_FX,
    lastDrawnUid: null,
    pendingDiscard: state.pendingDiscard,
    cardsPlayedThisTurn: state.cardsPlayedThisTurn,
    cardGivenThisTurn: state.cardGivenThisTurn,
    bonusTurn: state.bonusTurn,
    abilityInUse: state.abilityInUse,
    pendingWard: state.pendingWard,
    pendingGrace: state.pendingGrace,
    destroyedTraps: state.destroyedTraps,
    pinnedTraps: state.pinnedTraps,
    seals: sealViews(state),
    specters: specterViews(state),
    enchantedTiles: state.enchantedTiles,
    blackFlames: state.blackFlames,
    scarletFlames: state.scarletFlames,
    winter: state.winter,
    rifts: riftsOf(state.board),
    voidScars: state.voidScars,
    floodedTiles: state.floodedTiles,
    crystals: state.crystals,
    hellGates: state.hellGates,
    pendingRaid: state.pendingRaid,
    pendingBluff: state.pendingBluff,
    beasts: state.beasts,
    souls: state.souls,
    dead: state.dead,
    pendingOmen: state.pendingOmen,
    inversion: state.inversion,
    elementals: state.elementals,
    walkEnd: null,
    log: [],
    isAnimating: false,
    turnCount: 0,
    error: null,
    stats: emptyStats(state.players),
  };
}

export function sealViews(state: GameState): SealView[] {
  return state.seals.map(({ tile, owner, kind }) => ({ tile, owner, kind }));
}

export function specterViews(state: GameState): SpecterView[] {
  return state.specters.map(({ tile, owner, kind }) => ({ tile, owner, kind }));
}
