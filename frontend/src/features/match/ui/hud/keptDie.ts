/** Oracle Eye keeps the highest die; the index of the one kept, or -1 when every die counts. */
export function keptDieIndex(dice: readonly number[], best: boolean): number {
  return best && dice.length > 1 ? dice.indexOf(Math.max(...dice)) : -1;
}
