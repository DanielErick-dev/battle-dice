import { describe, expect, it } from "vitest";
import {
  activate,
  card,
  eventsOfType,
  newGame,
  play,
  playerOf,
  readyAbility,
  withPlayer,
  withPlayers,
} from "../testing";
import { CHARM_ROUNDS, LOVE_ENERGY } from "../characters/enchantress/charm";
import type { BoardDefinition } from "../board/board";
import type { GameState, Player } from "./state";
import type { AimWard } from "./playerStatus";

/** Plain but for a way into hell, for the strikes that throw someone there. */
const BOARD: BoardDefinition = { size: 60, effects: { 50: { kind: "portal", to: 55, realm: "infernal" } } };
type Kit = Player["ability"];
type Patch = Parameters<typeof withPlayer>[2];

/** The attacker on 30, the target on 40, a third one at the back; everyone can pay. */
const against = (foe: Kit, target: Kit, patch: Patch = {}) =>
  withPlayers(newGame(BOARD, { foe, target, third: "doubleCast" }), {
    foe: { position: 30, energy: 10 },
    target: { position: 40, energy: 5, hand: [card("windStep", "t1"), card("windStep", "t2")], ...patch },
    third: { position: 5, energy: 5 },
  });

const ability = (choice: Parameters<typeof activate>[2]) => (state: GameState) =>
  activate(readyAbility(state, "foe"), "foe", { targetId: "target", ...choice }, [5]);
const playing = (id: Parameters<typeof card>[0], choice: Parameters<typeof play>[3]) => (state: GameState) =>
  play(withPlayer(state, "foe", { hand: [card(id, "strike"), card("windStep", "spare")] }), "foe", "strike", choice);

const strikes: { strike: string; foe: Kit; go: (state: GameState) => ReturnType<typeof play> }[] = [
  { strike: "Arcane Blast", foe: "doubleCast", go: playing("arcaneBlast", { targetId: "target" }) },
  { strike: "Rift of the Abyss", foe: "hellsDrag", go: playing("abyssRift", { targetId: "target" }) },
  { strike: "Time Warp's halt", foe: "timeWarp", go: ability({ power: "halt" }) },
  { strike: "Time Warp's reversal", foe: "timeWarp", go: ability({ power: "reverse" }) },
  { strike: "Hell's Drag", foe: "hellsDrag", go: ability({}) },
  { strike: "Poisoned Contract", foe: "poisonedContract", go: ability({}) },
  { strike: "Tenzai's water", foe: "fourElements", go: ability({ element: "water" }) },
];

const wards: { ward: AimWard; kit: Kit; patch: Patch }[] = [
  { ward: "untamed", kit: "doubleCast", patch: { untamed: 2 } },
  { ward: "susanoo", kit: "ocularAwakening", patch: { spectralArmour: 2 } },
  { ward: "armour", kit: "doubleCast", patch: { spectralArmour: 2 } },
  { ward: "aegis", kit: "doubleCast", patch: { divineAegis: 2 } },
];

/** What a strike could take or change on the one it's aimed at. */
const harmed = (state: GameState) => {
  const { position, hand, energy, skipTurns, reversedRolls, burning, prophecy, charm } = playerOf(state, "target");
  return { position, hand, energy, skipTurns, reversedRolls, burning, prophecy, charm };
};

describe.each(strikes)("$strike", ({ foe, go }) => {
  it("lands on someone with no protection", () => {
    const start = against(foe, "doubleCast");
    const { state, events } = go(start);
    expect([...eventsOfType(events, "cardBlocked"), ...eventsOfType(events, "abilityBlocked")]).toEqual([]);
    const bound = state.elementals.tethers.length > 0;
    expect(bound || JSON.stringify(playerOf(state, "target")) !== JSON.stringify(playerOf(start, "target"))).toBe(true);
  });

  it.each(wards)("is turned away by $ward, and still spent", ({ ward, kit, patch }) => {
    const start = against(foe, kit, patch);
    const { state, events } = go(start);
    expect(harmed(state)).toEqual(harmed(start));
    const blocked = [...eventsOfType(events, "cardBlocked"), ...eventsOfType(events, "abilityBlocked")];
    expect(blocked).toMatchObject([{ playerId: "foe", targetId: "target", ward }]);
    expect(state.elementals.tethers).toEqual([]);
  });

  it("aimed at a warded Enchantress does nothing to her, but charms whoever aimed", () => {
    const start = against(foe, "crimsonBall", { spectralArmour: 2 });
    const { state } = go(start);
    expect(harmed(state)).toEqual(harmed(start));
    expect(playerOf(state, "foe").charm).toMatchObject({ by: "target", rounds: CHARM_ROUNDS + 1 });
  });
});

describe("Kage in her Susanoo against the Enchantress", () => {
  const BLAST = playing("arcaneBlast", { targetId: "target" });
  const inSusanoo = (patch: Patch = {}, her: Patch = {}) =>
    withPlayer(against("ocularAwakening", "crimsonBall", her), "foe", { spectralArmour: 3, ...patch });
  const charmed = { charm: { by: "target", rounds: 3, dizzy: false } };

  it("strikes her and isn't charmed: the Susanoo keeps the charm off", () => {
    const { state, events } = BLAST(inSusanoo());
    expect(playerOf(state, "target").position).toBeLessThan(40);
    expect(playerOf(state, "foe").charm).toBeNull();
    expect(eventsOfType(events, "charmed")).toEqual([]);
  });

  it("charmed before raising it, she still can't: the attack is lost and pays the Enchantress", () => {
    const { state, events } = BLAST(inSusanoo(charmed));
    expect(playerOf(state, "target")).toMatchObject({ position: 40, energy: 5 + LOVE_ENERGY });
    expect(playerOf(state, "foe").charm?.by).toBe("target");
    expect(eventsOfType(events, "loveRefused")).toHaveLength(1);
  });

  it("meets the Love Shield all the same, uncharmed", () => {
    const { state, events } = BLAST(inSusanoo({}, { enchantress: { loveShield: card("loveShield", "shield") } }));
    expect(playerOf(state, "target")).toMatchObject({ position: 40, enchantress: { loveShield: null } });
    expect(playerOf(state, "foe").charm).toBeNull();
    expect(eventsOfType(events, "loveShieldStruck")).toHaveLength(1);
  });

  it("a Love Shield can't push the attack through her charmed one's own ward", () => {
    const shielded = inSusanoo({}, { enchantress: { loveShield: card("loveShield", "shield") } });
    const start = withPlayer(shielded, "third", { ...charmed, position: 35, spectralArmour: 2 });
    const { state } = BLAST(start);
    expect(playerOf(state, "third").position).toBe(35);
    expect(playerOf(state, "target").position).toBe(40);
  });
});
