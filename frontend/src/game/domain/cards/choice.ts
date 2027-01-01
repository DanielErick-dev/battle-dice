import { alliesOf } from "../core/teams";
import { CARD_CATALOG, type CardId } from "./catalog";
import { looseCards } from "./hand";
import { GameRuleError } from "../core/errors";
import { opponentsInSpace } from "../board/reach";
import type { Draft } from "../core/draft";
import { DICE_SIDES } from "../core/dice";
import { isOffBoard } from "../core/playerStatus";
import { dragTargets } from "../characters/seraphiel/seraph";
import { riftBehind, type HarmTable } from "./exclusive";
import { mirageFire } from "../characters/kage/cards";
import { slideTile } from "../characters/fairy/cards";
import type { Element } from "../characters/tenzai/types";
import type { Clause } from "../characters/scribe/types";
import type { DanceStep } from "../characters/enchantress/types";
import type { RouletteColour } from "../characters/jester/types";
import type { TimedBlessing } from "../board/types";
import type { BeastKind } from "../characters/morwen/types";
import { breathTargets } from "../characters/necromancer/cards";
import { isOutOfSight } from "../characters/warden/shadow";
import type { CardInstance, Player, PlayerId } from "../core/state";

export interface CardChoice {
  targetId?: PlayerId;
  value?: number;
  /** Hand cards burnt to pay for a card that asks for them (see CardDefinition.sacrifices). */
  sacrificeUids?: readonly string[];
  /** What Tenzai's Elemental Exchange turns into. */
  element?: Element;
  clauses?: readonly Clause[];
  blessings?: readonly TimedBlessing[];
  /** The Grand Ball's steps for each charmed opponent. */
  dance?: readonly DanceStep[];
  /** The Roulette: the tiles bet on. */
  colour?: RouletteColour;
  /** The Whistle's beast, or the Body Swap's skeleton. */
  beastId?: string;
  /** The Metamorphosis. */
  form?: BeastKind;
}

/** Anyone in the same place, protected or not; the Call of the Abyss only reaches the main path (see dragTargets). */
export function cardTargets(
  table: Pick<HarmTable, "board" | "blackFlames" | "enchantedTiles" | "winter" | "scarletFlames">,
  players: readonly Player[],
  playerId: PlayerId,
  cardId: CardId,
): Player[] {
  const { board, blackFlames } = table;
  // A hand to a teammate reaches them wherever they are, but there's no walking while off the board.
  if (CARD_CATALOG[cardId].targetsAlly)
    return alliesOf(players, playerId).filter((ally) => cardId !== "friendlyShove" || !isOffBoard(ally));
  // A Warden out of sight with no decoy can't be picked at all.
  const inSpace = opponentsInSpace(board, players, playerId).filter((player) => !isOutOfSight(player));
  // Only those close enough to her snow or ice can slide onto it.
  if (cardId === "slipperyTrack") return inSpace.filter((player) => slideTile(table, playerId, player) !== null);
  // Only those close enough to one of her black fires can be lured onto it.
  if (cardId === "scarletMirage")
    return inSpace.filter((player) => mirageFire(board, blackFlames, playerId, player) !== null);
  // Only those with one of the player's rifts somewhere behind them can be called back to it.
  if (cardId === "riftCall") return inSpace.filter((player) => riftBehind(board, player, playerId) !== null);
  // The Plague Breath only carries so far.
  if (cardId === "plagueBreath") {
    const me = players.find(({ id }) => id === playerId);
    const near = me ? breathTargets({ board, players }, me) : [];
    return inSpace.filter((player) => near.includes(player));
  }
  // Nothing to bluff in an empty hand, or one bluffed through.
  if (cardId === "bluff")
    return inSpace.filter((player) => looseCards(player.hand).some((card) => card.bluffedBy === undefined));
  // On her own tile there is no distance to judge.
  if (cardId === "finalJudgment") {
    const here = players.find((player) => player.id === playerId)?.position;
    return inSpace.filter((player) => (player.warden.clone ?? player.position) !== here);
  }
  if (cardId !== "abyssCall" && cardId !== "abyssRift") return inSpace;
  const draggable = new Set(dragTargets(board, players, playerId).map((player) => player.id));
  return inSpace.filter((player) => draggable.has(player.id));
}

export function validTarget(
  draft: Draft,
  playerId: PlayerId,
  cardId: CardId,
  targetId: PlayerId | undefined,
): PlayerId {
  const target = cardTargets(
    {
      board: draft.state.board,
      blackFlames: draft.blackFlames,
      enchantedTiles: draft.enchantedTiles,
      winter: draft.winter,
      scarletFlames: draft.scarletFlames,
    },
    draft.players,
    playerId,
    cardId,
  ).find((player) => player.id === targetId);
  if (!target) throw new GameRuleError("INVALID_TARGET");
  return target.id;
}

export function validSacrifices(
  hand: readonly CardInstance[],
  card: CardInstance,
  uids: readonly string[] = [],
): CardInstance[] {
  const needed = CARD_CATALOG[card.cardId].sacrifices ?? 0;
  // A Sealed Scroll only leaves the hand torn up (see breakScroll).
  const picked = hand.filter((held) => held.uid !== card.uid && !held.scroll && uids.includes(held.uid));
  if (picked.length !== needed || new Set(uids).size !== needed) throw new GameRuleError("INVALID_SACRIFICE");
  return picked;
}

export function validValue(value: number | undefined): number {
  if (value === undefined || !Number.isInteger(value) || value < 1 || value > DICE_SIDES) {
    throw new GameRuleError("INVALID_VALUE");
  }
  return value;
}

export function validColour(colour: RouletteColour | undefined): RouletteColour {
  if (colour !== "red" && colour !== "black") throw new GameRuleError("INVALID_COLOUR");
  return colour;
}
