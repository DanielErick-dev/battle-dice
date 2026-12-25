import { walkPath } from "../../board/paths";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import type { DiceRoller } from "../../core/dice";
import type { Player, PlayerId } from "../../core/state";
import type { WardenState } from "./types";

/** No Trace: every FADE_EVERY of his own turns he is unseen for FADE_ROUNDS rounds. */
export const FADE_EVERY = 4;
export const FADE_ROUNDS = 2;

export function isWarden(player: Player): boolean {
  return player.ability === "faceTheft";
}

/** Nobody else sees him: his piece, his walks and what befalls him are kept from them. */
export function isUnseen(player: Player): boolean {
  return player.warden.shadow > 0 || player.warden.clone !== null;
}

/** Out of sight with no decoy in his place: nothing can be aimed at him. */
export function isOutOfSight(player: Player): boolean {
  return player.warden.shadow > 0 && player.warden.clone === null;
}

/** As the others see him: standing where his decoy is. */
export function asSeen(player: Player): Player {
  const { clone } = player.warden;
  return clone === null ? player : { ...player, position: clone, realmEntry: null };
}

export function patchWarden(draft: Draft, playerId: PlayerId, patch: (warden: WardenState) => Partial<WardenState>) {
  updatePlayer(draft, playerId, (player) => ({ warden: { ...player.warden, ...patch(player.warden) } }));
}

/** Unseen for at least `rounds` more of his turn starts. */
export function fade(draft: Draft, playerId: PlayerId, rounds: number, passive = false): void {
  patchWarden(draft, playerId, (warden) => ({ shadow: Math.max(warden.shadow, rounds) }));
  draft.events.push({ type: "wardenFaded", playerId, rounds, passive });
}

/** His turn starting: the shadow wears down a round, and No Trace may fade him again. */
export function tickShadow(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  if (!isWarden(player)) return;
  const wasUnseen = isUnseen(player);
  const fadeClock = player.warden.fadeClock + 1;
  patchWarden(draft, playerId, (warden) => ({
    shadow: Math.max(0, warden.shadow - 1),
    fadeClock: fadeClock >= FADE_EVERY ? 0 : fadeClock,
  }));
  if (fadeClock >= FADE_EVERY) {
    fade(draft, playerId, FADE_ROUNDS, true);
    return;
  }
  const after = playerIn(draft, playerId);
  if (wasUnseen && !isUnseen(after)) draft.events.push({ type: "wardenRevealed", playerId, tile: after.position });
}

/** His turn ending: the mirror and the stolen ability's turn are spent. */
export function wearTurnTricks(draft: Draft, playerId: PlayerId): void {
  const { warden } = playerIn(draft, playerId);
  if (warden.mirrored || warden.stoleThisTurn)
    patchWarden(draft, playerId, () => ({ mirrored: false, stoleThisTurn: false }));
}

/** Hollow Clone: his decoy stays where he stands and he slips away unseen. */
export function hollowClone(draft: Draft, playerId: PlayerId): void {
  const { position } = playerIn(draft, playerId);
  patchWarden(draft, playerId, () => ({ clone: position }));
  draft.events.push({ type: "wardenFaded", playerId, rounds: 0, passive: false, clone: position });
}

/** After his own roll the decoy throws a die of its own and walks it, as he would. */
export function walkClone(draft: Draft, playerId: PlayerId, rollDie: DiceRoller): void {
  const { clone } = playerIn(draft, playerId).warden;
  if (clone === null) return;
  const die = rollDie();
  const path = walkPath(draft.state.board, clone, die);
  patchWarden(draft, playerId, () => ({ clone: path.at(-1) ?? clone }));
  draft.events.push({ type: "cloneWalked", playerId, die, path });
}

/** The decoy turns to smoke: struck by `by`'s aim, or by his own hand reshaping the board. Reveals him if no shadow is left. */
export function shatterClone(draft: Draft, wardenId: PlayerId, by: PlayerId): void {
  const { clone } = playerIn(draft, wardenId).warden;
  if (clone === null) return;
  // Struck by a rival, the shadow it hid him in goes with it.
  patchWarden(draft, wardenId, (warden) => ({ clone: null, shadow: by === wardenId ? warden.shadow : 0 }));
  draft.events.push({ type: "cloneShattered", playerId: wardenId, by, tile: clone });
  const after = playerIn(draft, wardenId);
  if (!isUnseen(after)) draft.events.push({ type: "wardenRevealed", playerId: wardenId, tile: after.position });
}

/** Aimed at a Warden behind his decoy: the aim is spent on it (true), and the real one shows. */
export function aimedAtClone(draft: Draft, by: PlayerId, targetId: PlayerId | null | undefined): boolean {
  if (targetId === null || targetId === undefined || targetId === by) return false;
  if (playerIn(draft, targetId).warden.clone === null) return false;
  shatterClone(draft, targetId, by);
  return true;
}
