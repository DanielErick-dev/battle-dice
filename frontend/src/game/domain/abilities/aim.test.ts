import { describe, expect, it } from "vitest";
import { aimAbility } from "./aim";
import { abilityCycle } from "./charge";
import { playerIn } from "../core/draft";
import { draftOf, eventsOfType, newGame, playerOf, withPlayers } from "../testing";
import type { GameState, Player, PlayerId } from "../core/state";

const BOARD = { size: 60, effects: {} };
const ARMED = abilityCycle("silentVerdict");

const duel = (patches: Record<PlayerId, Partial<Player>> = {}): GameState =>
  withPlayers(newGame(BOARD, { hero: "timeWarp", rival: null }), patches);
const withJudge = (patches: Record<PlayerId, Partial<Player>> = {}): GameState =>
  withPlayers(newGame(BOARD, { hero: "timeWarp", rival: null, judge: "silentVerdict" }), patches);

function aim(state: GameState, targetId: PlayerId, by: PlayerId = "hero") {
  const draft = draftOf(state);
  return { draft, aim: aimAbility(draft, by, playerOf(state, targetId), "timeWarp") };
}

describe("aimAbility", () => {
  it("strikes an unprotected target", () => {
    const { draft, aim: result } = aim(duel(), "rival");
    expect(result).toEqual({ by: "hero", at: "rival", turned: false });
    expect(draft.events).toEqual([]);
  });

  it("is spent with BLOQUEADO on a protected target", () => {
    const { draft, aim: result } = aim(duel({ rival: { spectralArmour: 1 } }), "rival");
    expect(result).toBeNull();
    expect(draft.events).toEqual([
      { type: "abilityBlocked", playerId: "hero", targetId: "rival", ability: "timeWarp", ward: "armour" },
    ]);
  });

  it("names the ward that turned it away: Untamed first, then Convergence, Susanoo, the armour and the Aegis", () => {
    const tenzai = playerOf(duel(), "rival").tenzai;
    const wards: [Partial<Player>, string][] = [
      [{ untamed: 1, spectralArmour: 1, divineAegis: 1 }, "untamed"],
      [{ tenzai: { ...tenzai, converged: 1 }, spectralArmour: 1 }, "convergence"],
      [{ ability: "ocularAwakening", spectralArmour: 1, divineAegis: 1 }, "susanoo"],
      [{ spectralArmour: 1, divineAegis: 1 }, "armour"],
      [{ divineAegis: 1 }, "aegis"],
    ];
    for (const [patch, ward] of wards) {
      const [blocked] = eventsOfType(aim(duel({ rival: patch }), "rival").draft.events, "abilityBlocked");
      expect(blocked?.ward, ward).toBe(ward);
    }
  });

  it("turns on the attacker when aimed at Themis with her verdict armed", () => {
    const { aim: result } = aim(withJudge({ judge: { abilityCharge: ARMED } }), "judge");
    expect(result).toEqual({ by: "judge", at: "hero", turned: true });
  });

  it("turns a marked attacker's aim at anyone, even at a protected target", () => {
    const state = withJudge({ judge: { abilityCharge: ARMED }, hero: { justiceMarks: 1 }, rival: { untamed: 1 } });
    const { draft, aim: result } = aim(state, "rival");
    expect(result).toEqual({ by: "judge", at: "hero", turned: true });
    expect(eventsOfType(draft.events, "abilityBlocked")).toEqual([]);
  });

  it("marks the attacker when Themis's verdict isn't armed, and the aim goes on", () => {
    const { draft, aim: result } = aim(withJudge({ judge: { abilityCharge: 0 } }), "rival");
    expect(result).toEqual({ by: "hero", at: "rival", turned: false });
    expect(playerIn(draft, "hero").justiceMarks).toBe(1);
  });

  it("marks an attacker even when the ward then turns the aim away", () => {
    const { draft, aim: result } = aim(withJudge({ judge: { abilityCharge: 0 }, rival: { divineAegis: 2 } }), "rival");
    expect(result).toBeNull();
    expect(playerIn(draft, "hero").justiceMarks).toBe(1);
  });

  it("never judges Themis's own aim", () => {
    const state = withJudge({ judge: { abilityCharge: ARMED, justiceMarks: 1 } });
    const { aim: result } = aim(state, "rival", "judge");
    expect(result).toEqual({ by: "judge", at: "rival", turned: false });
  });
});
