import { rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft, isAbilityReady } from "../../abilities/charge";
import { pushPath, walkPath } from "../../board/paths";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { GameRuleError } from "../../core/errors";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import type { Board, TileId } from "../../board/types";
import type { CardInstance, GameState, Player, PlayerId } from "../../core/state";
import type { GameEvent } from "../../core/events";
import type { Clause, Prophecy, Tally } from "./types";
import { HIDDEN, type Hidden } from "../../core/hidden";
import { answerLove } from "../enchantress/charm";
import { aimedAtClone, isOutOfSight } from "../warden/shadow";
import { isPlainTile } from "./seals";

/** Ink Drops that fill the Blood Prophecy. */
export const INK_MAX = 4;
/** Clauses a prophecy is written with. */
export const PROPHECY_CLAUSES = 2;
/** Per clause met (doubled for two or more): energy and charge taken, and stars added to every card in hand. */
export const PROPHECY_ENERGY = 3;
export const PROPHECY_CHARGE = 1;
export const PROPHECY_SURCHARGE = 1;
/** How close to another player counts as the Approach. */
export const APPROACH_REACH = 3;

export const CLAUSES: readonly Clause[] = [
  "hasty",
  "hesitant",
  "restless",
  "restrained",
  "awakening",
  "caution",
  "ambition",
  "misstep",
  "cleanGround",
  "approach",
];

const EMPTY_TALLY: Tally = { die: null, cards: 0, ability: false, gained: false, misstep: false, approach: false };

export function isScribe(player: Player): boolean {
  return player.ability === "poisonedContract";
}

/** +`drops` Ink to every Scribe in `scribes`, up to INK_MAX. */
export function addInk(draft: Draft, scribes: readonly PlayerId[], drops: number): void {
  for (const id of scribes) {
    const scribe = playerIn(draft, id);
    if (!isScribe(scribe)) continue;
    const ink = Math.min(INK_MAX, scribe.scribe.ink + drops);
    if (ink === scribe.scribe.ink) continue;
    updatePlayer(draft, id, () => ({ scribe: { ink } }));
    draft.events.push({ type: "inkGained", playerId: id, ink });
  }
}

/** Every Scribe facing the player who just played a card gains a drop. */
export function inkFromCard(draft: Draft, playerId: PlayerId): void {
  addInk(
    draft,
    rivalsOf(draft.players, playerId).map((other) => other.id),
    1,
  );
}

/** Clauses picked: distinct, from the list, exactly `count`. */
export function validClauses(clauses: readonly Clause[] | undefined, count: number): Clause[] {
  const picked = clauses ?? [];
  if (picked.length !== count || new Set(picked).size !== count || picked.some((clause) => !CLAUSES.includes(clause))) {
    throw new GameRuleError("INVALID_CLAUSES");
  }
  return [...picked];
}

/** A prophecy on `targetId` for their next turn (replacing any other); the clauses stay the writer's secret. */
export function prophesy(draft: Draft, owner: PlayerId, targetId: PlayerId, clauses: readonly Clause[]): void {
  const prophecy: Prophecy = { owner, clauses: [...clauses], armed: false, tally: EMPTY_TALLY };
  updatePlayer(draft, targetId, () => ({ prophecy }));
  draft.events.push({ type: "prophecyWritten", playerId: owner, targetId, clauses: clauses.length });
}

/** The Blood Prophecy, from full ink: spends it all on `targetId`. */
export function writeProphecy(
  draft: Draft,
  playerId: PlayerId,
  targetId: PlayerId,
  clauses: readonly Clause[] | undefined,
): void {
  const scribe = playerIn(draft, playerId);
  if (!isScribe(scribe)) throw new GameRuleError("NO_ABILITY");
  if (scribe.scribe.ink < INK_MAX) throw new GameRuleError("INK_NOT_FULL");
  const target = rivalsOf(draft.players, playerId).find((player) => player.id === targetId);
  if (!target || isOutOfSight(target)) throw new GameRuleError("INVALID_TARGET");
  const picked = validClauses(clauses, PROPHECY_CLAUSES);
  updatePlayer(draft, playerId, () => ({ scribe: { ink: 0 } }));
  // Written on a Warden's decoy, the ink is spent on smoke.
  if (aimedAtClone(draft, playerId, targetId)) return;
  const struck = answerLove(draft, playerId, targetId, {});
  if (struck !== null) prophesy(draft, playerId, struck, picked);
}

/** A turn starting: a prophecy waiting on this player starts counting, from a clean tally. */
export function armProphecy(draft: Draft, playerId: PlayerId): void {
  const { prophecy } = playerIn(draft, playerId);
  if (!prophecy || prophecy.armed) return;
  updatePlayer(draft, playerId, () => ({ prophecy: { ...prophecy, armed: true, tally: EMPTY_TALLY } }));
}

function patchTally(draft: Draft, playerId: PlayerId, patch: (tally: Tally) => Partial<Tally>): void {
  const { prophecy } = playerIn(draft, playerId);
  if (!prophecy?.armed) return;
  updatePlayer(draft, playerId, () => ({
    prophecy: { ...prophecy, tally: { ...prophecy.tally, ...patch(prophecy.tally) } },
  }));
}

export function tallyDie(draft: Draft, playerId: PlayerId, face: number): void {
  patchTally(draft, playerId, () => ({ die: face }));
}

export function tallyCard(draft: Draft, playerId: PlayerId): void {
  patchTally(draft, playerId, (tally) => ({ cards: tally.cards + 1 }));
}

export function tallyAbility(draft: Draft, playerId: PlayerId): void {
  patchTally(draft, playerId, () => ({ ability: true }));
}

/** A tile with something on it: the board's own effect (energy and charge tiles count as plain), or someone's spell or water. */
export function marked(
  draft: Pick<
    GameState,
    "seals" | "specters" | "blackFlames" | "scarletFlames" | "enchantedTiles" | "floodedTiles" | "voidScars"
  >,
  board: Board,
  tile: TileId,
): boolean {
  if (!isPlainTile(board, tile)) return true;
  const onTile = (spell: { tile: TileId }) => spell.tile === tile;
  return (
    draft.seals.some(onTile) ||
    draft.specters.some(onTile) ||
    draft.blackFlames.some(onTile) ||
    draft.scarletFlames.some(onTile) ||
    draft.enchantedTiles.some(onTile) ||
    draft.voidScars.some(onTile) ||
    draft.floodedTiles.includes(tile)
  );
}

/** Once a command is resolved: what it showed of a prophesied player (gains, walks over marked tiles, near others). */
export function tallyCommand(draft: Draft): void {
  const { board } = draft.state;
  for (const player of draft.players) {
    if (!player.prophecy?.armed) continue;
    const before = draft.state.players.find((candidate) => candidate.id === player.id);
    const tiles = walkedTiles(draft.events, player.id);
    const drew = draft.events.some(
      (event) => (event.type === "cardDrawn" || event.type === "cardsStolen") && event.playerId === player.id,
    );
    const gained = drew || (before !== undefined && player.energy > before.energy);
    const others = draft.players.filter((other) => other.id !== player.id).map((other) => other.position);
    const near = (tile: TileId) => others.some((position) => within(board, tile, position));
    patchTally(draft, player.id, (tally) => ({
      gained: tally.gained || gained,
      // Spells broken on the way are gone from the draft: the state before the command still has them.
      misstep: tally.misstep || tiles.some((tile) => marked(draft, board, tile) || marked(draft.state, board, tile)),
      approach: tally.approach || tiles.some(near),
    }));
  }
}

function walkedTiles(events: readonly GameEvent[], playerId: PlayerId): TileId[] {
  return events.flatMap((event) => {
    if ((event.type === "playerMoved" || event.type === "tideSurfed") && event.playerId === playerId)
      return [...event.path];
    if (event.type === "cardTeleported" && event.playerId === playerId) return [event.to];
    return [];
  });
}

/** Two tiles at most APPROACH_REACH steps apart along the way, either direction (realm tracks included). */
function within(board: Board, from: TileId, to: TileId): boolean {
  return (
    from === to ||
    walkPath(board, from, APPROACH_REACH).includes(to) ||
    pushPath(board, from, APPROACH_REACH).includes(to)
  );
}

/** Which of `clauses` the turn met. */
export function clausesMet(
  draft: Draft,
  player: Player,
  clauses: readonly (Clause | Hidden)[],
  tally: Tally,
): Clause[] {
  const { board } = draft.state;
  const met: Record<Clause, boolean> = {
    hasty: tally.die !== null && tally.die >= 4,
    hesitant: tally.die !== null && tally.die <= 3,
    restless: tally.cards > 0,
    restrained: tally.cards === 0,
    awakening: tally.ability,
    caution: !tally.ability && isAbilityReady(player),
    ambition: tally.gained,
    misstep: tally.misstep,
    cleanGround: !marked(draft, board, player.position),
    approach:
      tally.approach ||
      draft.players.some(
        (other) => other.id !== player.id && Math.abs(other.position - player.position) <= APPROACH_REACH,
      ),
  };
  return clauses.filter((clause): clause is Clause => clause !== HIDDEN && met[clause]);
}

/** Their turn ending: an armed prophecy is judged and lifted. One clause met costs once, two or more twice. */
export function judgeProphecy(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  const { prophecy } = player;
  if (!prophecy?.armed) return;
  updatePlayer(draft, playerId, () => ({ prophecy: null }));
  const met = clausesMet(draft, player, prophecy.clauses, prophecy.tally);
  const hits = met.length;
  const times = Math.min(hits, 2);
  const energy =
    times > 0 ? gainEnergy(draft, prophecy.owner, loseEnergy(draft, playerId, PROPHECY_ENERGY * times)) : 0;
  const taken = Math.min(playerIn(draft, playerId).abilityCharge, PROPHECY_CHARGE * times);
  const surcharge = PROPHECY_SURCHARGE * times;
  if (times > 0) {
    updatePlayer(draft, playerId, (current) => ({
      abilityCharge: current.abilityCharge - taken,
      hand: surcharged(current.hand, surcharge),
    }));
    const { becameReady } = chargeInDraft(draft, prophecy.owner, taken, { fromBoard: true });
    if (becameReady) announceReady(draft, prophecy.owner);
  }
  draft.events.push({
    type: "prophecyJudged",
    playerId,
    owner: prophecy.owner,
    hits,
    clauses: [...prophecy.clauses],
    met,
    energy,
    charge: times > 0 ? taken : 0,
    surcharge: times > 0 ? surcharge : 0,
  });
}

/** Every card `stars` dearer (cheaper when negative); a card never costs less than nothing. */
export function surcharged(hand: readonly CardInstance[], stars: number): CardInstance[] {
  return hand.map((card) => ({ ...card, surcharge: (card.surcharge ?? 0) + stars }));
}
