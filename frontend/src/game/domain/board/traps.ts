import type { Draft } from "../core/draft";
import type { TileId } from "./types";

/** Gone for good: harmless, no longer hidden nor pinned. The caller announces how it went. */
export function smashTrap(draft: Draft, tile: TileId): void {
  draft.hiddenTraps = draft.hiddenTraps.filter((trap) => trap !== tile);
  if (!draft.destroyedTraps.includes(tile)) draft.destroyedTraps = [...draft.destroyedTraps, tile];
  draft.pinnedTraps = draft.pinnedTraps.filter((pinned) => pinned !== tile);
}
