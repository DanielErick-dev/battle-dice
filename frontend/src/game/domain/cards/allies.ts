import { advance, moveOther } from "../characters/themis/cards";
import { sapMovement } from "../characters/alva/systems";
import { gainEnergy } from "../core/energy";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import { alliesOf } from "../core/teams";
import type { PlayerId } from "../core/state";

/** Friendly Shove: tiles the teammate walks. */
export const SHOVE_TILES = 3;
/** Shared Breath: energy the teammate gets. */
export const BREATH_ENERGY = 3;
/** Battle Cry: added to the next roll of the whole team. */
export const CRY_BONUS = 3;

/** The teammate walks SHOVE_TILES, and the tile they stop on acts. */
export function friendlyShove(draft: Draft, allyId: PlayerId): void {
  moveOther(draft, allyId, () => advance(draft, allyId, SHOVE_TILES));
}

/** The teammate gets energy, and one lost turn back. */
export function sharedBreath(draft: Draft, playerId: PlayerId, allyId: PlayerId): void {
  const { skipTurns } = playerIn(draft, allyId);
  const energy = gainEnergy(draft, allyId, BREATH_ENERGY);
  const freed = Math.min(1, skipTurns);
  updatePlayer(draft, allyId, (ally) => ({
    skipTurns: ally.skipTurns - freed,
    // What held them for that turn lets go of it too.
    chained: Math.max(0, ally.chained - freed),
    snowbound:
      ally.snowbound && ally.snowbound.rounds > freed
        ? { ...ally.snowbound, rounds: ally.snowbound.rounds - freed }
        : null,
  }));
  draft.events.push({ type: "breathShared", playerId, targetId: allyId, energy, freed: freed > 0 });
}

/** The whole team, the one who shouts included, rolls CRY_BONUS more next time. */
export function battleCry(draft: Draft, playerId: PlayerId): void {
  const team = [playerId, ...alliesOf(draft.players, playerId).map(({ id }) => id)];
  for (const id of team) {
    const amount = sapMovement(draft, id, CRY_BONUS);
    updatePlayer(draft, id, (player) => ({ diceBonuses: [...player.diceBonuses, { amount, rolls: 1 }] }));
  }
  draft.events.push({ type: "battleCried", playerId, targetIds: team, bonus: CRY_BONUS });
}
