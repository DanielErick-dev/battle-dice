import { discardRandom, looseCards } from "./hand";
import { inHell } from "../characters/seraphiel/seraph";
import { pushPath } from "../board/paths";
import { loseEnergy } from "../core/energy";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import type { TileId } from "../board/types";
import type { PlayerId } from "../core/state";

/** What a stop in hell cost: a random card, energy or a turn. */
export type HellWound = "card" | "energy" | "turn";

/** The Hell's Debt burnt into someone's soul: one wound is paid at the end of each turn they play. */
export interface SoulMark {
  by: PlayerId;
  /** Still to pay, next one first. */
  wounds: readonly HellWound[];
}

export type HellDebtEvent =
  | { type: "soulMarked"; playerId: PlayerId; by: PlayerId; wounds: readonly HellWound[] }
  /** One wound paid; `spared` when they had nothing to lose, thrown back instead. A card lost follows as cardDiscarded. */
  | { type: "soulPaid"; playerId: PlayerId; wound: HellWound; energyLost: number; spared: boolean; left: number };

export const WOUND_ENERGY = 2;
/** Tiles a marked player with nothing left to give is thrown back, the tile there left alone. */
export const DEBT_PUSH = 2;

/** Hell's own harm on `tile` goes on the tally of whoever it struck, had they anything to lose or not. */
export function tallyWound(draft: Draft, playerId: PlayerId, tile: TileId, ...wounds: readonly HellWound[]): void {
  if (!inHell(draft.state.board, tile)) return;
  updatePlayer(draft, playerId, (player) => ({ hellWounds: [...player.hellWounds, ...wounds] }));
}

/** `debtor`'s whole tally passes onto `targetId`'s soul, `times` over, behind any debt already there. */
export function markSoul(draft: Draft, debtor: PlayerId, by: PlayerId, targetId: PlayerId, times: number): void {
  const { hellWounds } = playerIn(draft, debtor);
  updatePlayer(draft, debtor, () => ({ hellWounds: [] }));
  const wounds = Array.from({ length: times }, () => hellWounds).flat();
  if (wounds.length === 0) return;
  updatePlayer(draft, targetId, ({ soulMark }) => ({
    soulMark: { by, wounds: [...(soulMark?.wounds ?? []), ...wounds] },
  }));
  draft.events.push({ type: "soulMarked", playerId: targetId, by, wounds });
}

/** The next wound of a marked soul, as their turn ends. The mark is within: no ward raised since keeps it out. */
export function payHellDebt(draft: Draft, playerId: PlayerId): void {
  const { soulMark, hand, energy } = playerIn(draft, playerId);
  const [wound, ...wounds] = soulMark?.wounds ?? [];
  if (!soulMark || !wound) return;
  updatePlayer(draft, playerId, () => ({ soulMark: wounds.length > 0 ? { ...soulMark, wounds } : null }));

  const spared = (wound === "card" && looseCards(hand).length === 0) || (wound === "energy" && energy === 0);
  const energyLost = wound === "energy" ? loseEnergy(draft, playerId, WOUND_ENERGY) : 0;
  draft.events.push({ type: "soulPaid", playerId, wound, energyLost, spared, left: wounds.length });
  if (spared) throwBack(draft, playerId, soulMark.by);
  else if (wound === "card") discardRandom(draft, playerId);
  else if (wound === "turn") updatePlayer(draft, playerId, (player) => ({ skipTurns: player.skipTurns + 1 }));
}

function throwBack(draft: Draft, playerId: PlayerId, by: PlayerId): void {
  const { position, realmEntry, swallowed } = playerIn(draft, playerId);
  // Inside a frog there is nowhere to be thrown.
  if (swallowed) return;
  const path = pushPath(draft.state.board, position, DEBT_PUSH, realmEntry);
  const to = path.at(-1);
  if (to === undefined) return;
  draft.events.push({ type: "playerPushed", playerId, by, path });
  updatePlayer(draft, playerId, () => ({ position: to }));
}
