import { at } from "../core/invariant";
import { GameRuleError, type GameErrorCode } from "../core/errors";
import { draftState, playerIn, startDraft, type Draft } from "../core/draft";
import { crownAndFall } from "../characters/seraphiel/seraph";
import { endTurn } from "../core/turn";
import { tallyCommand } from "../characters/scribe/prophecy";
import { feedTheVoid } from "../characters/zarek/feed";
import { drainCondenser } from "../characters/alchemist/condenser";
import { tugWebs } from "../characters/morwen/spider";
import { stirTheDead } from "../characters/necromancer/falls";
import type { Omen, PendingOmen } from "../characters/morwen/types";
import type { RandomSource } from "../core/random";
import type { GameState, Held, Player, PlayerId } from "../core/state";
import type { GameTransition } from "./types";

export function currentPlayer(state: GameState): Player {
  return at(state.players, state.currentPlayerIndex);
}

export function assertCanAct(state: GameState, playerId: PlayerId): void {
  if (state.status === "finished") throw new GameRuleError("GAME_FINISHED");
  if (!state.players.some((player) => player.id === playerId)) throw new GameRuleError("UNKNOWN_PLAYER");
  if (currentPlayer(state).id !== playerId) throw new GameRuleError("NOT_YOUR_TURN");
  if (state.pendingDiscard) throw new GameRuleError("DISCARD_PENDING");
  if (state.pendingWard) throw new GameRuleError("WARD_PENDING");
  if (state.pendingGrace) throw new GameRuleError("GRACE_PENDING");
  if (state.pendingBluff) throw new GameRuleError("BLUFF_PENDING");
  if (state.pendingOmen) throw new GameRuleError("OMEN_PENDING");
  if (state.pendingRaid) throw new GameRuleError("RAID_PENDING");
}

/** The paused prompt being answered, checked to exist and belong to the player. */
export function pendingAnswer<P>(
  state: GameState,
  pending: P | null,
  missing: GameErrorCode,
  isOwner: (pending: P) => boolean,
): P {
  if (state.status === "finished") throw new GameRuleError("GAME_FINISHED");
  if (!pending) throw new GameRuleError(missing);
  if (!isOwner(pending)) throw new GameRuleError("NOT_YOUR_TURN");
  return pending;
}

/** Ends the match with `winner`, dropping whatever prompt was open. */
export function crownWinner(draft: Draft, winner: PlayerId): GameTransition {
  draft.events.push({ type: "playerWon", playerId: winner });
  return {
    state: {
      ...draftState(draft),
      status: "finished",
      winnerId: winner,
      pendingDiscard: null,
      pendingWard: null,
      pendingGrace: null,
      pendingRaid: null,
      pendingBluff: null,
      pendingOmen: null,
    },
    events: draft.events,
  };
}

export const KEEPS_TURN = { endsTurn: false, extraTurn: false };

/** The draft a prompt's answer writes to, with the full hands that were waiting behind it. */
export function resumeDraft(state: GameState, { overflow = [] }: Held, random: RandomSource): Draft {
  const draft = startDraft(state, random);
  draft.overflow.push(...overflow);
  return draft;
}

const asPending = (omen: Omen | null, after: typeof KEEPS_TURN & Held): PendingOmen | null =>
  omen && { ...omen, ...after };

/** A win ends the game, a prompt pauses it, otherwise the turn ends if the command ends it. */
export function settle(
  draft: Draft,
  playerId: PlayerId,
  { endsTurn, extraTurn }: { endsTurn: boolean; extraTurn: boolean },
): GameTransition {
  const { state } = draft;
  tugWebs(draft);
  stirTheDead(draft);
  crownAndFall(draft);
  tallyCommand(draft);
  feedTheVoid(draft);
  drainCondenser(draft, state.pendingRaid !== null);
  // Stuck before rolling (a card or ability left them losing a turn): the turn is over there and then.
  const acting = currentPlayer(state);
  const over = endsTurn || playerIn(draft, acting.id).skipTurns > acting.skipTurns;
  const again = endsTurn ? extraTurn : state.bonusTurn || draft.extraTurn;
  // What a pause remembers, or a turn lost before it would be forgotten once it's answered.
  const after = { endsTurn: over, extraTurn: over ? again : extraTurn };
  // The Alchemist's graveyard pick waits like a plunder, across any other pause.
  const pendingRaid = draft.raid ? { ...draft.raid, ...after } : state.pendingRaid;
  const paused = (pause: Partial<GameState>): GameTransition => ({
    state: { ...draftState(draft), ...pause, pendingRaid },
    events: draft.events,
  });

  // Whoever acted wins first; anyone else may have been walked over the line by a card (Blind Justice).
  const atFinish = (player: Player) => player.position === state.board.finishTile;
  const winner = atFinish(playerIn(draft, playerId)) ? playerId : draft.players.find(atFinish)?.id;
  if (winner) {
    return crownWinner(draft, winner);
  }

  const held = { ...after, ...(draft.overflow.length > 0 && { overflow: draft.overflow }) };
  if (draft.bluff) return paused({ pendingBluff: { ...draft.bluff, ...held } });
  const pendingOmen = asPending(draft.omen, held);
  if (pendingOmen) return paused({ pendingOmen });
  if (draft.pendingGrace) return paused({ pendingGrace: { playerId, ...draft.pendingGrace, ...held } });
  if (draft.pendingWard) return paused({ pendingWard: { playerId, ...draft.pendingWard, ...held } });

  const [overflow, ...queued] = draft.overflow;
  if (overflow) {
    const pendingDiscard = { playerId: overflow.playerId, drawn: overflow.card, queued, ...after };
    return paused({ pendingDiscard });
  }

  if (pendingRaid) return paused({});

  if (!over) return { state: draftState(draft), events: draft.events };

  const currentPlayerIndex = endTurn(draft, again);
  return {
    state: {
      ...draftState(draft),
      currentPlayerIndex,
      turn: state.turn + 1,
      cardsPlayedThisTurn: 0,
      cardGivenThisTurn: false,
      abilityInUse: null,
      bonusTurn: false,
      // Asked as her turn began (which frog leaves).
      pendingOmen: asPending(draft.omen, KEEPS_TURN),
    },
    events: draft.events,
  };
}
