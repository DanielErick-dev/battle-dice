import { playerIn, type Draft } from "../core/draft";
import type { Player, PlayerId } from "../core/state";
import { unpinPassed } from "../characters/archer/arrowRain";
import { surf } from "../characters/auric/tide";
import { cutAtCrystal, shatterCrystal } from "../characters/bjorn/crystals";
import { walkTrampling } from "../characters/bjorn/untamed";
import { cutAtFrog, meetFrog } from "../characters/morwen/frog";
import { receiveGrace } from "../characters/seraphiel/seraph";
import { clipAtWalls, pullTethered } from "../characters/tenzai/elements";
import { crossSpecters } from "../characters/warden/specters";
import { getTile } from "./board";
import { resolveWard } from "./harm";
import { resolveLanding } from "./landing";
import { pushPath, walkPath } from "./paths";
import type { Board, TimedBlessing } from "./types";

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

/** Tiles between two players of the same space, whichever of them is ahead. */
export function distanceBetween(board: Board, from: Player, to: Player): number {
  if (from.position === to.position) return 0;
  const reach = board.tiles.length;
  const ahead = walkPath(board, from.position, reach, from.realmEntry).indexOf(to.position);
  if (ahead >= 0) return ahead + 1;
  const behind = pushPath(board, from.position, reach, from.realmEntry).indexOf(to.position);
  return behind >= 0 ? behind + 1 : 0;
}
