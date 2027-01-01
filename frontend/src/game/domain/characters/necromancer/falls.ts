// What a command's events mean to the dead: who fell, who walked past whom and who stopped on a skeleton.

import { pathReached } from "../../board/board";
import { aimWard } from "../../core/playerStatus";
import { diceFrom } from "../../core/dice";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { isRival } from "../../core/teams";
import { isFallen } from "../seraphiel/seraph";
import { isOutOfSight } from "../warden/shadow";
import type { TileId } from "../../board/types";
import type { GameEvent } from "../../core/events";
import type { Player, PlayerId } from "../../core/state";
import { crumble, onMainPath, progressOf, rebirth, REBIRTH_REACH, releaseSoul } from "./dead";

/** The carrier's turns the Plague lasts, whoever carries it. */
export const PLAGUE_ROUNDS = 4;

interface Move {
  playerId: PlayerId;
  to: TileId | undefined;
  /** Walked on their own feet: what the Plague spreads by, and the only way to come upon a skeleton. */
  walked?: readonly TileId[];
  /** Where the soul stays, when it isn't where they ended up. */
  soul?: TileId;
  /** A fall only if it took them back. */
  shoved?: boolean;
  fell?: boolean;
}

/** Where an event left each player, and whether it was a fall. */
function movesIn(event: GameEvent, playing: PlayerId): Move[] {
  switch (event.type) {
    case "playerMoved":
    case "tideSurfed":
      return [{ playerId: event.playerId, to: event.path.at(-1), walked: event.path }];
    case "playerPushed":
      return [{ playerId: event.playerId, to: event.path.at(-1), shoved: event.by !== event.playerId }];
    case "trapTriggered":
      return [{ playerId: event.playerId, to: event.to, soul: event.from, fell: true }];
    case "hiddenTrapSprung":
      return [{ playerId: event.playerId, to: event.to, soul: event.tile, fell: true }];
    case "realmEntered":
      return [{ playerId: event.playerId, to: event.to, soul: event.from, fell: event.realm === "infernal" }];
    case "hellDragged":
      return [{ playerId: event.targetId, to: event.to, soul: event.from, fell: true }];
    case "playerTrampled":
    case "wolfBit":
    case "webTugged":
    case "frogSpat":
    case "crystalShattered":
      return [{ playerId: event.playerId, to: event.path.at(-1), shoved: true }];
    case "tetherSwapped":
      return [
        { playerId: event.playerId, to: event.to },
        { playerId: event.targetId, to: event.from, shoved: true },
      ];
    case "breezeStolen":
    case "voidRollTaken":
    case "tetherPulled":
      return [{ playerId: event.playerId, to: event.path.at(-1), walked: event.path }];
    case "spiderSummoned":
    case "spiderlingTied":
    case "webYanked":
      return event.dragged.map(({ playerId, path }) => ({ playerId, to: path.at(-1), shoved: true }));
    // The trap each one is pulled to has the last word.
    case "graveHandsRose":
      return event.dragged.map(({ playerId, path }) => ({ playerId, to: path.at(-1) }));
    case "whirlpoolPulled":
      return event.pulled.map((playerId) => ({ playerId, to: event.tile, shoved: true }));
    case "susanooRepelled":
      return [{ playerId: event.playerId, to: event.to, shoved: true }];
    case "cardTeleported":
      return [{ playerId: event.playerId, to: event.to, shoved: event.playerId !== playing }];
    case "portalEntered":
    case "tunnelDived":
    case "morwenLeapt":
    case "necromancerReborn":
    case "bodySwapped":
      return [{ playerId: event.playerId, to: event.to }];
    case "morwenTowed":
      return [{ playerId: event.playerId, to: event.path.at(-1) }];
    default:
      return [];
  }
}

/**
 * Reads whatever happened since it last ran: falls leave souls and wake him in another body, the Plague jumps to
 * whoever its carrier walks past, and rivals who walked onto a skeleton fight it.
 */
export function stirTheDead(draft: Draft): void {
  if (!draft.dead.length && !draft.players.some((player) => player.ability === "raiseDead" || player.plague)) return;
  const seen = (draft.afterlife ??= {
    read: 0,
    ...whereabouts(draft.state.players),
  });
  const playing = draft.state.players[draft.state.currentPlayerIndex]?.id ?? "";
  const { board } = draft.state;
  const spots = { ...seen.spots };
  const sentBack = new Map<PlayerId, TileId>();
  const afoot = new Set<PlayerId>();
  const fresh = draft.events.slice(seen.read);
  for (const event of fresh) {
    for (const move of movesIn(event, playing)) {
      const before = spots[move.playerId] ?? board.startTile;
      if (move.walked) passPlague(draft, move.playerId, move.walked, spots);
      const back = move.to !== undefined && pathReached(board, move.to) < pathReached(board, before);
      if (move.to !== undefined) spots[move.playerId] = move.to;
      // Only the last of their moves counts: thrown somewhere else after the walk, they were carried there.
      if (move.walked) afoot.add(move.playerId);
      else afoot.delete(move.playerId);
      if (!move.fell && !(move.shoved && back)) continue;
      const fallen = playerIn(draft, move.playerId);
      if (event.type === "realmEntered" && isFallen(fallen)) continue;
      const soul = move.soul ?? move.to;
      if (soul !== undefined && !isOutOfSight(fallen)) releaseSoul(draft, move.playerId, soul);
      const from = move.soul ?? before;
      // Once inside a realm, its own setbacks leave him there.
      if (move.to === undefined || !onMainPath(board, from) || sentBack.has(move.playerId)) continue;
      sentBack.set(move.playerId, from);
    }
  }
  // However it was lost: a tile, a card, snow, a frog, chains.
  for (const { id, skipTurns, position } of [...draft.players]) {
    const satOut = fresh.filter((event) => event.type === "turnSkipped" && event.playerId === id).length;
    if (skipTurns + satOut > (seen.skips[id] ?? 0)) releaseSoul(draft, id, position);
  }
  for (const [playerId, from] of sentBack) wakeElsewhere(draft, playerId, from);
  for (const { id, position } of [...draft.players]) if (afoot.has(id) && position !== seen.spots[id]) duel(draft, id);
  draft.afterlife = {
    read: draft.events.length,
    ...whereabouts(draft.players),
  };
}

function whereabouts(players: readonly Player[]) {
  return {
    spots: Object.fromEntries(players.map(({ id, position }) => [id, position])),
    skips: Object.fromEntries(players.map(({ id, skipTurns }) => [id, skipTurns])),
  };
}

/** Up in the nearest of his dead, if that beats where the fall took him. */
function wakeElsewhere(draft: Draft, playerId: PlayerId, from: TileId): void {
  const { board } = draft.state;
  const player = playerIn(draft, playerId);
  const fell = pathReached(board, from);
  // Anywhere beats being down in hell.
  const now = onMainPath(board, player.position) ? progressOf(board, player) : board.startTile - 1;
  const body = draft.dead
    .filter((undead) => undead.owner === playerId && undead.tile > now && Math.abs(undead.tile - fell) <= REBIRTH_REACH)
    .sort((a, b) => Math.abs(a.tile - fell) - Math.abs(b.tile - fell) || b.tile - a.tile)[0];
  if (body) rebirth(draft, playerId, body, player.position);
}

/** The first rival of its maker that the carrier walks past takes it, with the turns it had left. */
function passPlague(
  draft: Draft,
  playerId: PlayerId,
  path: readonly TileId[],
  spots: Readonly<Record<PlayerId, TileId>>,
): void {
  const { plague } = playerIn(draft, playerId);
  if (!plague) return;
  for (const tile of path) {
    const next = draft.players.find(
      (player) =>
        player.id !== playerId && spots[player.id] === tile && !player.plague && canCatch(draft, player.id, plague.by),
    );
    if (!next) continue;
    updatePlayer(draft, playerId, () => ({ plague: null }));
    updatePlayer(draft, next.id, () => ({ plague }));
    draft.events.push({ type: "plagueCaught", playerId: next.id, ...plague, from: playerId });
    return;
  }
}

function canCatch(draft: Draft, playerId: PlayerId, by: PlayerId): boolean {
  const player = playerIn(draft, playerId);
  return isRival(draft.players, by, playerId) && !aimWard(player) && !isOutOfSight(player);
}

/** Caught again, the Plague starts over. Nobody gives it to their own side. */
export function infect(draft: Draft, playerId: PlayerId, by: PlayerId): void {
  if (!isRival(draft.players, by, playerId)) return;
  const plague = { by, rounds: PLAGUE_ROUNDS };
  updatePlayer(draft, playerId, () => ({ plague }));
  draft.events.push({ type: "plagueCaught", playerId, ...plague, from: null });
}

/** Their die against the skeleton's: higher breaks it, anything else and they come out sick. */
function duel(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  const undead = draft.dead.find(({ tile, owner }) => tile === player.position && canCatch(draft, playerId, owner));
  if (!undead) return;
  const die = diceFrom(draft.random);
  const dice = [die(), die()] as const;
  const won = dice[0] > dice[1];
  const { id: deadId, owner, tile } = undead;
  draft.events.push({ type: "deadDuel", playerId, owner, deadId, tile, dice, won });
  if (won) crumble(draft, owner, [undead]);
  else infect(draft, playerId, owner);
}

/** The carrier's turn is over: the tile they stopped on gains a soul, unless they never got to play. */
export function wearPlague(draft: Draft, playerId: PlayerId, played: boolean): void {
  const { plague, position } = playerIn(draft, playerId);
  if (!plague) return;
  if (played) releaseSoul(draft, playerId, position);
  const rounds = plague.rounds - 1;
  updatePlayer(draft, playerId, () => ({ plague: rounds > 0 ? { ...plague, rounds } : null }));
  if (rounds <= 0) draft.events.push({ type: "plagueEnded", playerId });
}
