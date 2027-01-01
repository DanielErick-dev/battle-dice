import { isRival } from "../core/teams";
import { getTile, pathReached } from "./board";
import { coverOf } from "./cover";
import { HIDDEN_TRAP_PUSH, relocateHiddenTrap } from "./hiddenTraps";
import { loseEnergy } from "../core/energy";
import { moveTo, playerIn, updatePlayer, type Draft } from "../core/draft";
import { isUntouchable } from "../core/playerStatus";
import { pushPath } from "./paths";
import { swallow } from "../characters/zarek/void";
import { takeRandomCard } from "../cards/hand";
import { tallyWound } from "../cards/hellDebt";
import { kindle } from "../characters/akane/fire";
import type { Threat, TileId, TrapCurse } from "./types";
import type { VoidScar } from "../characters/zarek/types";
import type { PlayerId } from "../core/state";

export const TRAP_DRAIN_ENERGY = 2;

/** Null too when the harm is smashed, pinned by Arrow Rain or under something else. */
export function threatAt(draft: Draft, tile: TileId): Threat | null {
  if (draft.pinnedTraps.includes(tile)) return null;
  const cover = coverOf({ ...draft, board: draft.state.board }, tile);
  // A seal only breaks under its writer's rivals: for him what's beneath is still there.
  if (cover !== null && cover !== "seal") return null;
  if (draft.hiddenTraps.includes(tile)) return "hiddenTrap";
  if (draft.destroyedTraps.includes(tile)) return null;
  const { kind } = getTile(draft.state.board, tile).effect;
  return kind === "trap" || kind === "curse" ? kind : null;
}

/** Swallowed by the Void, or let through to strike. */
export function resolveWard(draft: Draft, playerId: PlayerId, tile: TileId, threat: Threat, use: boolean): void {
  if (use) swallow(draft, playerId, tile, threat);
  else if (threat === "skipTurn") loseTurns(draft, playerId, tile);
  else strike(draft, playerId, tile, threat);
}

/** One prison at a time: taken off the board, they leave snow and chains behind, lost turns included. */
export function breakLoose(draft: Draft, playerId: PlayerId): void {
  updatePlayer(draft, playerId, ({ skipTurns, snowbound, chained }) => ({
    skipTurns: Math.max(0, skipTurns - (snowbound?.rounds ?? 0) - chained),
    snowbound: null,
    chained: 0,
  }));
}

/** A doubled rift takes two. */
export function loseTurns(draft: Draft, playerId: PlayerId, tile: TileId): void {
  const turns = getTile(draft.state.board, tile).rift?.doubled ? 2 : 1;
  draft.events.push({ type: "skipTurnGained", playerId, tile, ...(turns > 1 && { turns }) });
  updatePlayer(draft, playerId, (player) => ({ skipTurns: player.skipTurns + turns }));
  tallyWound(draft, playerId, tile, "turn");
}

/**
 * The Arcane Shield blocks traps but not curses; a found hidden trap moves, blocked or not.
 * `limit`: whoever was dragged to the trap never ends up past it.
 */
export function strike(draft: Draft, playerId: PlayerId, tile: TileId, threat: Threat, limit?: TileId): void {
  const { board } = draft.state;
  const effect = getTile(board, tile).effect;

  const curses = getTile(board, tile).rift?.doubled ? 2 : 1;
  if (threat === "curse") {
    if (effect.kind === "curse") tileCurse(draft, playerId, tile, effect.curse, curses);
    return;
  }

  if (threat === "hiddenTrap") moveHiddenTrap(draft, tile);
  if (playerIn(draft, playerId).shielded) {
    updatePlayer(draft, playerId, () => ({ shielded: false }));
    draft.events.push({ type: "trapBlocked", playerId, tile, ward: "shield", hidden: threat === "hiddenTrap" });
    return;
  }

  if (threat === "hiddenTrap") {
    const to = pushPath(board, tile, HIDDEN_TRAP_PUSH).at(-1) ?? tile;
    draft.events.push({ type: "hiddenTrapSprung", playerId, tile, to });
    moveTo(draft, playerId, to);
    kindle(draft, playerId);
    return;
  }
  if (effect.kind !== "trap") return;
  const to = limit !== undefined && pathReached(board, limit) < effect.to ? limit : effect.to;
  draft.events.push({ type: "trapTriggered", playerId, from: tile, to });
  moveTo(draft, playerId, to);
  // A trap only stokes Akane's Inner Flame.
  kindle(draft, playerId);
  if (effect.curse) tileCurse(draft, playerId, tile, effect.curse, curses);
}

/** The tile's own curse, which hell also writes on its victim's tally. */
function tileCurse(draft: Draft, playerId: PlayerId, tile: TileId, curse: TrapCurse, times: number): void {
  for (let count = 0; count < times; count++) applyCurse(draft, playerId, curse);
  tallyWound(draft, playerId, tile, curse === "discard" ? "card" : "energy");
}

/**
 * A tile the Void marked purple: its harm strikes all but Zarek's side and the protected, doubled if he paid for it;
 * the Arcane Shield stops a trap.
 */
export function strikeScar(draft: Draft, playerId: PlayerId, scar: VoidScar): void {
  if (!isRival(draft.players, playerId, scar.owner)) return;
  if (isUntouchable(playerIn(draft, playerId))) {
    draft.events.push({ type: "armourHeld", playerId, tile: scar.tile });
    return;
  }
  const times = scar.doubled ? 2 : 1;
  const { harm, tile } = scar;
  if (harm.kind === "skipTurn") {
    draft.events.push({ type: "skipTurnGained", playerId, tile, ...(times > 1 && { turns: times }) });
    updatePlayer(draft, playerId, (player) => ({ skipTurns: player.skipTurns + times }));
    return;
  }
  if (harm.kind === "curse") {
    for (let curse = 0; curse < times; curse++) applyCurse(draft, playerId, harm.curse);
    return;
  }
  if (playerIn(draft, playerId).shielded) {
    updatePlayer(draft, playerId, () => ({ shielded: false }));
    draft.events.push({ type: "trapBlocked", playerId, tile, ward: "shield", hidden: false });
    return;
  }
  const { realmEntry } = playerIn(draft, playerId);
  const to = pushPath(draft.state.board, tile, harm.back * times, realmEntry).at(-1) ?? tile;
  draft.events.push({ type: "trapTriggered", playerId, from: tile, to });
  moveTo(draft, playerId, to);
  if (harm.curse) for (let curse = 0; curse < times; curse++) applyCurse(draft, playerId, harm.curse);
}

/** Found, the hidden trap on `tile` moves elsewhere in its zone. */
export function moveHiddenTrap(draft: Draft, tile: TileId): void {
  draft.hiddenTraps = relocateHiddenTrap(
    draft.state.board,
    draft.hiddenTraps,
    tile,
    draft.random,
    draft.destroyedTraps,
  );
}

export function applyCurse(draft: Draft, playerId: PlayerId, curse: TrapCurse): void {
  if (curse === "discard") {
    const card = takeRandomCard(draft, playerId);
    draft.events.push({ type: "trapCursed", playerId, curse, card, energyLost: 0 });
    return;
  }
  const energyLost = loseEnergy(draft, playerId, TRAP_DRAIN_ENERGY);
  draft.events.push({ type: "trapCursed", playerId, curse, card: null, energyLost });
}
