import { isRival } from "../../core/teams";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { playerIn, type Draft } from "../../core/draft";
import { isUntouchable } from "../../core/playerStatus";
import type { TileId } from "../../board/types";
import type { PlayerId } from "../../core/state";
import { isUnseen, isWarden } from "./shadow";

/** What he takes from each rival he walks past, or stops beside, while unseen. */
export const PICKPOCKET_ENERGY = 2;

/** Unseen, his walk robs every rival on it, once each; whoever is armoured, swallowed or unseen too is spared. */
export function pickPockets(draft: Draft, playerId: PlayerId, path: readonly TileId[]): void {
  const warden = playerIn(draft, playerId);
  if (!isWarden(warden) || !isUnseen(warden)) return;
  const passed = draft.players
    .filter((rival) => isRival(draft.players, playerId, rival.id) && path.includes(rival.position))
    .filter((rival) => !isUntouchable(rival) && !rival.swallowed && !isUnseen(rival))
    .sort((a, b) => path.indexOf(a.position) - path.indexOf(b.position));
  for (const { id } of passed) {
    const energy = loseEnergy(draft, id, PICKPOCKET_ENERGY);
    if (energy === 0) continue;
    gainEnergy(draft, playerId, energy);
    draft.events.push({ type: "pocketPicked", playerId: id, by: playerId, energy });
  }
}
