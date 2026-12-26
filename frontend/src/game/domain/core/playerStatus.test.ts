import { describe, expect, it } from "vitest";
import { aimWard, inSusanoo, isSeated, isUntouchable } from "./playerStatus";
import { newGame, playerOf } from "../testing";
import type { AbilityId } from "../abilities/ability";
import { NO_MORWEN } from "../characters/morwen/types";
import type { Player } from "./state";

const base = (ability: AbilityId | null = "doubleCast") =>
  playerOf(newGame({ size: 30, effects: {} }, { hero: ability }), "hero");
const hero = (patch: Partial<Player> = {}, ability: AbilityId | null = "doubleCast"): Player => ({
  ...base(ability),
  ...patch,
});
const converged = (): Player => ({ ...base(), tenzai: { ...base().tenzai, converged: 1 } });

describe("isSeated", () => {
  it("seats a player losing turns", () => {
    expect(isSeated(hero({ skipTurns: 1 }))).toBe(true);
    expect(isSeated(hero())).toBe(false);
  });

  it("keeps standing whoever is stuck in snow or held in heaven's chains", () => {
    expect(isSeated(hero({ skipTurns: 2, snowbound: { owner: "fairy", rounds: 2 } }))).toBe(false);
    expect(isSeated(hero({ skipTurns: 3, chained: 3 }))).toBe(false);
  });
});

describe("isUntouchable", () => {
  it("holds under the Spectral Armour, Untamed and Convergence", () => {
    expect(isUntouchable(hero({ spectralArmour: 1 }))).toBe(true);
    expect(isUntouchable(hero({ untamed: 1 }))).toBe(true);
    expect(isUntouchable(converged())).toBe(true);
  });

  it("holds under the Crimson Moon and inside a frog", () => {
    expect(isUntouchable(hero({ morwen: { ...NO_MORWEN, moon: 1 } }))).toBe(true);
    expect(aimWard(hero({ morwen: { ...NO_MORWEN, moon: 1 } }))).toBe("moon");
    expect(aimWard(hero({ swallowed: { beastId: "frog", back: 10 } }))).toBe("swallowed");
  });

  it("doesn't hold under the Heavenly Aegis alone, nor the Arcane Shield", () => {
    expect(isUntouchable(hero({ divineAegis: 3, shielded: true }))).toBe(false);
  });
});

describe("inSusanoo", () => {
  it("is Kage Rubra's armour only", () => {
    expect(inSusanoo(hero({ spectralArmour: 2 }, "ocularAwakening"))).toBe(true);
    expect(inSusanoo(hero({ spectralArmour: 0 }, "ocularAwakening"))).toBe(false);
    expect(inSusanoo(hero({ spectralArmour: 2 }))).toBe(false);
  });
});

describe("aimWard", () => {
  it("is null for an unprotected player, the Arcane Shield and blessings included", () => {
    expect(aimWard(hero({ shielded: true, blessings: [{ kind: "halo", turnsLeft: 2, fresh: false }] }))).toBeNull();
  });

  it("picks Untamed, then Convergence, Susanoo, the armour and the Aegis", () => {
    const everything = { untamed: 1, spectralArmour: 1, divineAegis: 1 };
    expect(aimWard(hero(everything, "ocularAwakening"))).toBe("untamed");
    expect(aimWard({ ...converged(), spectralArmour: 1, divineAegis: 1 })).toBe("convergence");
    expect(aimWard(hero({ spectralArmour: 1, divineAegis: 1 }, "ocularAwakening"))).toBe("susanoo");
    expect(aimWard(hero({ spectralArmour: 1, divineAegis: 1 }))).toBe("armour");
    expect(aimWard(hero({ divineAegis: 1 }))).toBe("aegis");
  });
});
