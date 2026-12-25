import { rivalsOf } from "../../core/teams";
import { pushPath } from "../../board/paths";
import { opponentsInReach, opponentsInSpace } from "../../board/reach";
import { rarityLevel } from "../../cards/catalog";
import { handOverCards, looseCards } from "../../cards/hand";
import { gainEnergy, loseEnergy, MAX_ENERGY } from "../../core/energy";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import type { DiceRoller } from "../../core/dice";
import { GameRuleError } from "../../core/errors";
import { aimWard } from "../../core/playerStatus";
import { shuffle } from "../../core/random";
import type { CardInstance, PendingBluff, Player, PlayerId } from "../../core/state";
import type { Board, TileId } from "../../board/types";
import { VERDICT_MULTIPLIER, judgeAim } from "../themis/verdict";
import { stepBack } from "../scribe/cards";
import {
  CARD_GAMBLE_JACKPOT,
  CARD_GAMBLE_LOSES_UP_TO,
  moveEnergy,
  pickCards,
  seizeCards,
  throwLuckyDie,
} from "./cardGamble";
import type { RouletteColour } from "./types";

/** Heads or Tails: the energy heads pays and the tiles tails costs. */
export const COIN_ENERGY = 3;
export const COIN_BACK = 3;
/** A bluffed card played: with no card to hand over the energy goes, and with none of that, these tiles. */
export const BLUFF_ENERGY = 3;
export const BLUFF_BACK = 3;
/** Roulette: the tiles a winning colour throws its opponents back, the energy for each, and what a miss costs. */
export const ROULETTE_PUSH = 5;
export const ROULETTE_ENERGY = 2;
export const ROULETTE_BACK = 3;
/** All-in: cards taken from each opponent on a win and on the jackpot (which also fills the energy). */
export const ALL_IN_STOLEN = 1;
export const ALL_IN_JACKPOT_STOLEN = 2;

/** Heads or Tails: heads pays energy and leaves the turn's card unspent; tails walks her back. */
export function tossCoin(draft: Draft, playerId: PlayerId): void {
  const heads = draft.random() < 0.5;
  const gained = heads ? gainEnergy(draft, playerId, COIN_ENERGY) : 0;
  draft.events.push({ type: "coinTossed", playerId, heads, gained });
  if (heads) draft.freeCard = true;
  else stepBack(draft, playerId, COIN_BACK);
}

/** Marked Card: a losing roll of her next die of fortune comes up a jackpot (see throwLuckyDie). */
export function rigLuck(draft: Draft, playerId: PlayerId): void {
  updatePlayer(draft, playerId, () => ({ luckRigged: true }));
  draft.events.push({ type: "luckRigged", playerId });
}

/** Bluff: `count` random cards of the target's hand fail when played; nobody is told which, not even the target. */
export function plantBluff(draft: Draft, playerId: PlayerId, targetId: PlayerId, count: number): void {
  const clean = looseCards(playerIn(draft, targetId).hand).filter((card) => card.bluffedBy === undefined);
  const picked = new Set(
    shuffle(clean, draft.random)
      .slice(0, count)
      .map((card) => card.uid),
  );
  updatePlayer(draft, targetId, (player) => ({
    hand: player.hand.map((card) => (picked.has(card.uid) ? { ...card, bluffedBy: playerId } : card)),
  }));
  draft.events.push({ type: "bluffPlanted", playerId, targetId });
}

/** A bluffed card just played by someone else: it does nothing, and costs a card, else energy, else tiles. */
export function springBluff(draft: Draft, playerId: PlayerId, card: CardInstance, by: PlayerId): void {
  const called = { type: "bluffCalled", playerId, by, cardId: card.cardId } as const;
  const { hand, energy } = playerIn(draft, playerId);
  if (looseCards(hand).length > 0) {
    draft.events.push({ ...called, penalty: "card", lost: 0 });
    draft.bluff = { playerId, by };
  } else if (energy > 0) {
    draft.events.push({ ...called, penalty: "energy", lost: loseEnergy(draft, playerId, BLUFF_ENERGY) });
  } else {
    draft.events.push({ ...called, penalty: "tiles", lost: 0 });
    stepBack(draft, playerId, BLUFF_BACK, by);
  }
}

/** The card the bluffed player picks to hand over; forged for the Jester when it's a character's own. */
export function payBluff(draft: Draft, { playerId, by }: PendingBluff, cardUid: string): void {
  const card = looseCards(playerIn(draft, playerId).hand).find((held) => held.uid === cardUid);
  if (!card) throw new GameRuleError("UNKNOWN_CARD");
  if (playerIn(draft, by).ability === "cardGamble") seizeCards(draft, by, [{ from: playerId, cards: [card] }]);
  else handOverCards(draft, playerId, by, [card]);
}

/** Red pays on the even tiles, black on the odd ones. */
export function colourOf(tile: TileId): RouletteColour {
  return tile % 2 === 0 ? "red" : "black";
}

/** The opponents a winning `colour` would throw back right now. */
export function rouletteVictims(
  board: Board,
  players: readonly Player[],
  playerId: PlayerId,
  colour: RouletteColour,
): Player[] {
  return opponentsInReach(board, players, playerId).filter(
    (player) =>
      colourOf(player.position) === colour && pushPath(board, player.position, 1, player.realmEntry).length > 0,
  );
}

/** Roulette: her colour half the time; cast by a rule that picks nothing, the colour is luck's too. */
export function spinRoulette(draft: Draft, playerId: PlayerId, pick: RouletteColour | null): void {
  const colour = pick ?? (draft.random() < 0.5 ? "red" : "black");
  const won = draft.random() < 0.5;
  draft.events.push({ type: "rouletteSpun", playerId, colour, won });
  if (!won) {
    stepBack(draft, playerId, ROULETTE_BACK);
    return;
  }
  const victims = rouletteVictims(draft.state.board, draft.players, playerId, colour);
  for (const victim of victims) stepBack(draft, victim.id, ROULETTE_PUSH, playerId);
  if (victims.length > 0) moveEnergy(draft, playerId, null, playerId, victims.length * ROULETTE_ENERGY);
}

/** All-in: one die of fortune against every opponent at once. */
export function goAllIn(draft: Draft, playerId: PlayerId, rollDie: DiceRoller): void {
  const { value, rigged } = throwLuckyDie(draft, playerId, rollDie);
  const won = value > CARD_GAMBLE_LOSES_UP_TO;
  const jackpot = value >= CARD_GAMBLE_JACKPOT;
  draft.events.push({
    type: "gambleRolled",
    playerId,
    value,
    won,
    allIn: true,
    ...(rigged !== undefined && { rigged }),
  });
  if (!won) {
    const takers = rivalsOf(draft.players, playerId);
    for (const taker of shuffle(takers, draft.random)) {
      handOverCards(draft, playerId, taker.id, pickCards(draft, playerId, 1, false));
    }
    return;
  }

  const { board } = draft.state;
  const reachable = opponentsInReach(board, draft.players, playerId);
  const count = jackpot ? ALL_IN_JACKPOT_STOLEN : ALL_IN_STOLEN;
  for (const target of opponentsInSpace(board, draft.players, playerId)) {
    const ward = reachable.includes(target) ? null : aimWard(target);
    if (ward) draft.events.push({ type: "cardBlocked", playerId, targetId: target.id, cardId: "allIn", ward });
  }
  // One attack, however many it strikes: it goes before Themis once, and she takes it all back when it's judged.
  const aimed = reachable.find((player) => player.ability === "silentVerdict") ?? reachable[0];
  const judgeId = aimed && judgeAim(draft, playerId, aimed.id, { cardId: "allIn" });
  if (judgeId) {
    const owed = count * VERDICT_MULTIPLIER;
    handOverCards(
      draft,
      playerId,
      judgeId,
      jackpot ? bestCards(draft, playerId, owed) : pickCards(draft, playerId, owed, false),
    );
    return;
  }
  if (jackpot) moveEnergy(draft, playerId, null, playerId, MAX_ENERGY);
  seizeCards(
    draft,
    playerId,
    reachable.map(({ id }) => ({
      from: id,
      cards: jackpot ? bestCards(draft, id, count) : pickCards(draft, id, count, false),
    })),
  );
}

/** The rarest cards in a hand, ties broken at random. */
function bestCards(draft: Draft, from: PlayerId, count: number): CardInstance[] {
  return shuffle(looseCards(playerIn(draft, from).hand), draft.random)
    .sort((a, b) => rarityLevel(b.cardId) - rarityLevel(a.cardId))
    .slice(0, count);
}
