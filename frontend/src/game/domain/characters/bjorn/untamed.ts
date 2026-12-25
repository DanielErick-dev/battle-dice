import { rivalsOf } from "../../core/teams";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { gainEnergy, loseEnergy } from "../../core/energy";
import { pushPath } from "../../board/paths";
import { isSeated, isUntouchable } from "../../core/playerStatus";
import { IMPETUS_PUSH, isAkane, setAblaze } from "../akane/fire";
import type { Player, PlayerId } from "../../core/state";
import type { TileId } from "../../board/types";

/** Own turns, counting the one it's used on: two whole rounds. */
export const UNTAMED_TURNS = 3;
export const TRAMPLE_PUSH = 6;
/** Brute Force, while Untamed: the throw, and the energy torn from each one thrown. */
export const BRUTE_PUSH = 8;
export const BRUTE_ENERGY = 2;

/** Time Warp's reversed rolls are shaken off too; `extra` turns on top of any Untamed still running. */
export function unleash(draft: Draft, playerId: PlayerId, extra = false): void {
  const turns = extra ? playerIn(draft, playerId).untamed + UNTAMED_TURNS - 1 : UNTAMED_TURNS;
  updatePlayer(draft, playerId, () => ({ untamed: turns, reversedRolls: 0 }));
  draft.events.push({ type: "untamedUnleashed", playerId, turns });
}

interface Trample {
  push: number;
  burns: boolean;
  /** Energy torn from each one thrown. */
  steals: number;
}

/** How hard a walker knocks those in the way (Bjorn, Akane's Impetus); `push` overrides the distance. */
function trampleOf(walker: Player, push?: number): Trample | null {
  if (walker.ability === "untamed") {
    const brute = walker.untamed > 0;
    const base = push ?? (brute ? BRUTE_PUSH : TRAMPLE_PUSH);
    return { push: walker.bjorn.doubleImpact > 0 ? base * 2 : base, burns: false, steals: brute ? BRUTE_ENERGY : 0 };
  }
  if (isAkane(walker) && walker.akane.impetusRolls > 0) return { push: IMPETUS_PUSH, burns: true, steals: 0 };
  return null;
}

/** A trampler tramples every touchable opponent on the path; playerMoved splits at each. */
export function walkTrampling(
  draft: Draft,
  playerId: PlayerId,
  path: readonly TileId[],
  dash = false,
  push?: number,
): PlayerId[] {
  const moved = (tiles: readonly TileId[]) =>
    draft.events.push({ type: "playerMoved", playerId, path: tiles, ...(dash && { dash }) });
  const trample = trampleOf(playerIn(draft, playerId), push);
  const thrown: PlayerId[] = [];
  if (!trample) {
    moved(path);
    return thrown;
  }

  let walked = 0;
  path.forEach((tile, index) => {
    const victims = rivalsOf(draft.players, playerId).filter(
      (player) => player.position === tile && !isUntouchable(player),
    );
    if (victims.length === 0) return;
    moved(path.slice(walked, index + 1));
    walked = index + 1;
    for (const victim of victims) {
      thrown.push(victim.id);
      const knocked = pushPath(draft.state.board, tile, trample.push, victim.realmEntry);
      const energyTaken =
        trample.steals > 0 ? gainEnergy(draft, playerId, loseEnergy(draft, victim.id, trample.steals)) : 0;
      draft.events.push({
        type: "playerTrampled",
        playerId: victim.id,
        by: playerId,
        tile,
        path: knocked,
        seated: isSeated(victim),
        ...(trample.burns && { burning: true }),
        ...(energyTaken > 0 && { energyTaken }),
      });
      updatePlayer(draft, victim.id, () => ({ position: knocked.at(-1) ?? tile }));
      if (trample.burns) setAblaze(draft, victim.id, playerId);
    }
  });
  if (walked < path.length) moved(path.slice(walked));
  return thrown;
}
