import type { Player } from "./state";

/** A view matter (shown on a chair, not standing in snow or chains), carried on the events. */
export function isSeated(player: Player): boolean {
  return player.skipTurns > 0 && player.snowbound === null && player.chained === 0 && player.swallowed === null;
}

/** Inside a frog or the Void: off the board, going nowhere and out of everyone's reach. */
export function isOffBoard(player: Player): boolean {
  return player.swallowed !== null || player.voidBound !== null;
}

/** Up on his Bone Colossus: nothing lying on the ground gets at him. */
export function onColossus(player: Player): boolean {
  return player.necromancer.colossus > 0;
}

/** Nothing other players aim at them gets through, from cards to a trample. */
export function isUntouchable(player: Player): boolean {
  return (
    player.spectralArmour > 0 ||
    player.untamed > 0 ||
    player.tenzai.converged > 0 ||
    player.morwen.moon > 0 ||
    isOffBoard(player)
  );
}

/** Also blocks the board's traps, curses and lost turns, but not hidden traps or black fire. */
export function inSusanoo(player: Player): boolean {
  return player.ability === "ocularAwakening" && player.spectralArmour > 0;
}

export type AimWard = "untamed" | "convergence" | "susanoo" | "armour" | "aegis" | "moon" | "swallowed";

export function aimWard(player: Player): AimWard | null {
  if (isOffBoard(player)) return "swallowed";
  if (player.untamed > 0) return "untamed";
  if (player.tenzai.converged > 0) return "convergence";
  if (player.morwen.moon > 0) return "moon";
  if (inSusanoo(player)) return "susanoo";
  if (player.spectralArmour > 0) return "armour";
  if (player.divineAegis > 0) return "aegis";
  return null;
}
