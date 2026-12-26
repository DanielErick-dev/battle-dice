import { rivalsOf } from "../../core/teams";
import type { DiceRoller } from "../../core/dice";
import { handOverCards, looseCards } from "../../cards/hand";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { getTile } from "../../board/board";
import { pushPath, walkPath } from "../../board/paths";
import { resolveLanding } from "../../board/landing";
import { resolveWard } from "../../board/harm";
import { walkTrampling } from "../bjorn/untamed";
import { crossSpecters } from "../warden/specters";
import { surf } from "../auric/tide";
import { cutAtCrystal, shatterCrystal } from "../bjorn/crystals";
import { unpinPassed } from "../archer/arrowRain";
import { markForJustice } from "./verdict";
import { clipAtWalls, pullTethered } from "../tenzai/elements";
import { cutAtFrog, meetFrog } from "../morwen/frog";
import { receiveGrace } from "../seraphiel/seraph";
import type { Board, TimedBlessing } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";

/** Cards Confiscation takes from the target's hand. */
export const CONFISCATED_CARDS = 2;
/** Tiles everyone walks under Blind Justice. */
export const JUSTICE_MARCH = 4;
/** Blind Justice walks Themis herself twice as far as everyone else. */
export const JUSTICE_MARCH_OWN = 8;
/** The highest die an opponent can throw under the Containment Decree, for DECREE_ROLLS rolls. */
export const CONTAINED_DIE = 3;
export const DECREE_ROLLS = 3;
/** The Final Judgment: every JUDGMENT_SPAN tiles between them (rounded up) is one die of tiles for her. */
export const JUDGMENT_SPAN = 3;

/** A die as the Containment Decree lets it fall: 4–6 fold onto 1–3, so each face stays as likely. */
export function containedFace(face: number): number {
  return ((face - 1) % CONTAINED_DIE) + 1;
}

/** Walks `tiles` ahead like a roll would (trampling, specters, crystals) and resolves the landing; returns who it trampled. */
export function advance(draft: Draft, playerId: PlayerId, tiles: number, push?: number): PlayerId[] {
  const { position, realmEntry, swallowed } = playerIn(draft, playerId);
  // Inside a frog nobody goes anywhere.
  if (swallowed) return [];
  const mouth = cutAtFrog(draft, playerId, walkPath(draft.state.board, position, tiles, realmEntry));
  const clipped = clipAtWalls(draft, playerId, mouth.path).path;
  const { path: walked, crystal } = cutAtCrystal(draft, playerId, clipped);
  const thrown = walkTrampling(draft, playerId, walked, false, push);
  const frog = mouth.frog && crystal === null && walked.at(-1) === mouth.frog.tile ? mouth.frog : null;
  const path = crystal === null && !frog ? [...walked, ...surf(draft, playerId, position, walked)] : walked;
  crossSpecters(draft, playerId, path);
  if (crystal !== null) {
    shatterCrystal(draft, playerId, crystal);
    unpinPassed(draft, path);
    return thrown;
  }
  if (frog) {
    unpinPassed(draft, path);
    meetFrog(draft, playerId, frog, mouth.rest);
    return thrown;
  }
  // Stopped dead by a wall: the tile they already stood on has had its say.
  if (path.length > 0) resolveLanding(draft, playerId, path.at(-1) ?? position);
  unpinPassed(draft, path);
  pullTethered(draft, playerId, path.length);
  return thrown;
}

/** Moves someone outside their own turn: they have none to answer prompts in, nor to take an extra one. */
export function moveOther(draft: Draft, playerId: PlayerId, move: () => void): void {
  if (playerIn(draft, playerId).swallowed) return;
  // Turned back on whoever is playing, it's their turn after all.
  if (draft.players[draft.state.currentPlayerIndex]?.id === playerId) {
    move();
    return;
  }
  const extraTurn = draft.extraTurn;
  move();
  draft.extraTurn = extraTurn;
  const ward = draft.pendingWard;
  draft.pendingWard = null;
  if (ward) resolveWard(draft, playerId, ward.tile, ward.threat, false);
  const grace = draft.pendingGrace;
  draft.pendingGrace = null;
  if (grace) takeTilesOwn(draft, playerId, grace);
}

/** Seraphiel with no turn to choose in: he gets what the tile gives anyone. */
function takeTilesOwn(draft: Draft, playerId: PlayerId, { tile, offer }: NonNullable<Draft["pendingGrace"]>): void {
  const { effect } = getTile(draft.state.board, tile);
  if (effect.kind === "blessing") {
    receiveGrace(draft, playerId, tile, offer, { blessing: effect.blessing as TimedBlessing });
  } else if (effect.kind === "card" && effect.cardId) {
    receiveGrace(draft, playerId, tile, offer, { cardId: effect.cardId });
  }
}

/** Blind Justice: from Themis on, in turn order, everyone walks JUSTICE_MARCH tiles (she JUSTICE_MARCH_OWN) with no roll and no say. */
export function blindJustice(draft: Draft, playerId: PlayerId): void {
  const ids = draft.players.map((player) => player.id);
  const first = ids.indexOf(playerId);
  const order = [...ids.slice(first), ...ids.slice(0, first)];
  draft.events.push({ type: "justiceMarched", playerId, tiles: JUSTICE_MARCH, own: JUSTICE_MARCH_OWN, order });
  for (const id of order) {
    if (id === playerId) {
      advance(draft, id, JUSTICE_MARCH_OWN);
      continue;
    }
    moveOther(draft, id, () => advance(draft, id, JUSTICE_MARCH));
  }
  // Back to her once everyone has walked (the camera followed each in turn).
  draft.events.push({ type: "justiceMarchEnded", playerId });
}

/** Confiscation: random cards of the target's straight into her hand (fewer if theirs is smaller). */
export function confiscate(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  const pile = looseCards(playerIn(draft, targetId).hand);
  const taken = [];
  while (taken.length < CONFISCATED_CARDS && pile.length > 0) {
    taken.push(...pile.splice(Math.floor(draft.random() * pile.length), 1));
  }
  handOverCards(draft, targetId, playerId, taken);
}

/** The Mark of Justice card: every opponent one mark further. */
export function markEveryone(draft: Draft, playerId: PlayerId): void {
  for (const rival of rivalsOf(draft.players, playerId)) markForJustice(draft, playerId, rival.id);
}

/** The Containment Decree: on every opponent, longer if one was already running. */
export function issueDecree(draft: Draft, playerId: PlayerId): void {
  const targetIds = rivalsOf(draft.players, playerId).map((player) => player.id);
  for (const id of targetIds) {
    updatePlayer(draft, id, (player) => ({ containedRolls: Math.max(player.containedRolls, DECREE_ROLLS) }));
  }
  draft.events.push({ type: "decreeIssued", playerId, targetIds, rolls: DECREE_ROLLS, cap: CONTAINED_DIE });
}

/** Tiles between two players of the same space, whichever of them is ahead. */
export function distanceBetween(board: Board, from: Player, to: Player): number {
  if (from.position === to.position) return 0;
  const reach = board.tiles.length;
  const ahead = walkPath(board, from.position, reach, from.realmEntry).indexOf(to.position);
  if (ahead >= 0) return ahead + 1;
  const behind = pushPath(board, from.position, reach, from.realmEntry).indexOf(to.position);
  return behind >= 0 ? behind + 1 : 0;
}

/** The Final Judgment: she walks ceil(distance / JUDGMENT_SPAN) × a Die of Justice; the target stays put. */
export function finalJudgment(draft: Draft, playerId: PlayerId, targetId: PlayerId, rollDie: DiceRoller): void {
  const distance = distanceBetween(draft.state.board, playerIn(draft, playerId), playerIn(draft, targetId));
  const die = rollDie();
  const tiles = Math.ceil(distance / JUDGMENT_SPAN) * die;
  draft.events.push({ type: "finalJudgment", playerId, targetId, distance, die, tiles });
  if (tiles > 0) advance(draft, playerId, tiles);
}
