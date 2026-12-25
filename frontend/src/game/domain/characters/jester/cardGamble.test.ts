import { describe, expect, it } from "vitest";
import { at } from "../../core/invariant";
import { ABILITY_CYCLE, abilityCycle } from "../../abilities/charge";
import {
  CARD_GAMBLE_DRAWS,
  CARD_GAMBLE_ENERGY,
  CARD_GAMBLE_EPICS,
  CARD_GAMBLE_JACKPOT,
  CARD_GAMBLE_JACKPOT_ENERGY,
  CARD_GAMBLE_LOSES_UP_TO,
  CARD_GAMBLE_STOLEN,
  playCardGamble,
} from "./cardGamble";
import { CARD_CATALOG } from "../../cards/catalog";
import { HAND_LIMIT } from "../../cards/hand";
import { abilityBlocker } from "../../abilities/blocker";
import { stolenBlocker } from "../warden/faceTheft";
import { draftState } from "../../core/draft";
import { seededRandom } from "../../core/random";
import { MAX_ENERGY } from "../../core/energy";
import { TRAP_AND_CURSE_BOARD } from "../../testing/boards";
import {
  activate,
  cards,
  copies,
  discard,
  draftOf,
  expectRuleError,
  newGame,
  playerOf,
  readyAbility,
  send,
  withPlayer,
  withPlayers,
} from "../../testing";
import type { CardInstance, GameState } from "../../core/state";

const aria = (state: GameState) => playerOf(state, "p1");
const gamble = (state: GameState, die: number) => activate(state, "p1", {}, [die]);
const energies = (state: GameState) => state.players.map((player) => player.energy);
const handSizes = (state: GameState) => state.players.map((player) => player.hand.length);
/** Plain cards owned by `owner`, told apart by their uid prefix. */
const theirs = (owner: string, count: number) => copies("windStep", count, `${owner}:`);
const alone = () =>
  withPlayer(readyAbility(newGame(TRAP_AND_CURSE_BOARD, { p1: "cardGamble" }), "p1"), "p1", {
    hand: cards("windStep", "healingHerb", "luckyCharm"),
    energy: 5,
  });
/** The gambler and two opponents, holding `hands` in seat order. */
const table = (hands: CardInstance[][]) =>
  withPlayers(newGame(TRAP_AND_CURSE_BOARD, { p1: "cardGamble", p2: null, p3: null }), {
    p1: { hand: hands[0], abilityCharge: ABILITY_CYCLE, energy: 5 },
    p2: { hand: hands[1], abilityCharge: 0 },
    p3: { hand: hands[2], abilityCharge: 0 },
  });

describe("Card Gamble", () => {
  it("charges over the short cycle", () => {
    expect(abilityCycle("cardGamble")).toBe(ABILITY_CYCLE);
  });

  describe("alone", () => {
    it("a low roll throws a random card away", () => {
      const { state, events } = gamble(alone(), CARD_GAMBLE_LOSES_UP_TO);
      expect(events).toContainEqual({ type: "gambleRolled", playerId: "p1", value: 2, won: false });
      expect(aria(state).hand).toHaveLength(2);
      expect(aria(state).discard).toHaveLength(1);
    });

    it("a high roll draws two cards", () => {
      const { state, events } = gamble(alone(), CARD_GAMBLE_LOSES_UP_TO + 1);
      expect(events).toContainEqual({ type: "gambleRolled", playerId: "p1", value: 3, won: true });
      expect(aria(state).hand).toHaveLength(3 + CARD_GAMBLE_DRAWS);
    });

    it("the jackpot conjures epic cards", () => {
      const conjured = aria(gamble(alone(), CARD_GAMBLE_JACKPOT).state).hand.slice(3);
      expect(conjured).toHaveLength(CARD_GAMBLE_EPICS);
      expect(conjured.every((card) => CARD_CATALOG[card.cardId].rarity === "epic")).toBe(true);
    });

    it.each([
      [2, 5 - CARD_GAMBLE_ENERGY],
      [3, 5 + CARD_GAMBLE_ENERGY],
      [CARD_GAMBLE_JACKPOT, 5 + CARD_GAMBLE_JACKPOT_ENERGY],
    ])("a %i leaves the energy at %i", (die, energy) => {
      expect(aria(gamble(alone(), die).state).energy).toBe(energy);
    });

    it("the jackpot never conjures a card behind a level, nor one that needs somebody else", () => {
      for (let seed = 0; seed < 100; seed++) {
        const draft = draftOf(alone(), seededRandom(seed));
        playCardGamble(draft, "p1", () => 6);
        for (const { cardId } of aria(draftState(draft)).hand) {
          const { unlockLevel, needsOpponent, needsAlly } = CARD_CATALOG[cardId];
          expect([unlockLevel, needsOpponent, needsAlly]).not.toContainEqual(expect.anything());
        }
      }
    });

    it("the jackpot never conjures a card aimed at an opponent", () => {
      for (let seed = 0; seed < 20; seed++) {
        const { state } = send(alone(), { type: "activateAbility", playerId: "p1" }, [CARD_GAMBLE_JACKPOT], seed);
        expect(aria(state).hand.every((card) => !CARD_CATALOG[card.cardId].targetsOpponent)).toBe(true);
      }
    });
  });

  describe("against opponents", () => {
    it("with opponents in the match but none in reach, a win brings nothing", () => {
      const start = table([theirs("p1", 2), theirs("p2", 3), theirs("p3", 3)]);
      const guarded = withPlayers(start, { p2: { spectralArmour: 2 }, p3: { spectralArmour: 2 } });
      expect(handSizes(gamble(guarded, CARD_GAMBLE_JACKPOT).state)).toEqual([2, 3, 3]);
    });

    it("a high roll steals two random cards from an opponent who has any", () => {
      const { state, events } = gamble(table([theirs("p1", 1), theirs("p2", 4), []]), CARD_GAMBLE_JACKPOT - 1);
      expect(handSizes(state)).toEqual([1 + CARD_GAMBLE_STOLEN, 2, 0]);
      const stolen = events.find((event) => event.type === "cardsStolen");
      expect(stolen).toMatchObject({ playerId: "p1", from: "p2", discarded: [] });
      expect(aria(state).hand).toEqual(
        expect.arrayContaining([...(stolen?.type === "cardsStolen" ? stolen.cards : [])]),
      );
    });

    it("bets against the opponent picked: a win steals from them, a loss hands them a card", () => {
      const won = activate(table([theirs("p1", 1), theirs("p2", 4), theirs("p3", 3)]), "p1", { targetId: "p3" }, [
        CARD_GAMBLE_JACKPOT - 1,
      ]);
      expect(handSizes(won.state)).toEqual([1 + CARD_GAMBLE_STOLEN, 4, 1]);
      const lost = activate(table([theirs("p1", 2), theirs("p2", 4), theirs("p3", 3)]), "p1", { targetId: "p3" }, [1]);
      expect(handSizes(lost.state)).toEqual([1, 4, 4]);
    });

    it("refuses a bet against someone who isn't an opponent", () => {
      const start = table([theirs("p1", 1), theirs("p2", 4), []]);
      expectRuleError(() => activate(start, "p1", { targetId: "p1" }, [5]), "INVALID_TARGET");
    });

    it("a low roll hands one random card to an opponent", () => {
      const { state, events } = gamble(table([theirs("p1", 3), [], []]), 1);
      expect(aria(state).hand).toHaveLength(2);
      expect(playerOf(state, "p2").hand.length + playerOf(state, "p3").hand.length).toBe(1);
      expect(events).toContainEqual(expect.objectContaining({ type: "cardsStolen", from: "p1" }));
    });

    it("the jackpot steals epics first, from an opponent holding some", () => {
      const epic = { uid: "p3:epic", cardId: "mysticGate" as const };
      const { state, events } = gamble(
        table([theirs("p1", 1), theirs("p2", 3), [...theirs("p3", 2), epic]]),
        CARD_GAMBLE_JACKPOT,
      );
      expect(events).toContainEqual(expect.objectContaining({ type: "cardsStolen", from: "p3" }));
      expect(aria(state).hand).toHaveLength(1 + CARD_GAMBLE_STOLEN);
      expect(aria(state).hand).toContainEqual(epic);
    });

    it("the jackpot tops up with random cards when there aren't enough epics", () => {
      const { state } = gamble(table([theirs("p1", 1), theirs("p2", 3), []]), CARD_GAMBLE_JACKPOT);
      expect(handSizes(state)).toEqual([1 + CARD_GAMBLE_STOLEN, 1, 0]);
    });

    describe("winning another character's own card", () => {
      const own = (uid: string) => ({ uid, cardId: "blindJustice" as const });
      const start = (mine: number, hand: CardInstance[]) => table([theirs("p1", mine), hand, []]);

      it("forges it: the original is discarded and a shared card of its rarity takes its place", () => {
        const { state, events } = gamble(start(1, [own("x1"), own("x2")]), 5);
        expect(playerOf(state, "p2").hand).toEqual([]);
        expect(playerOf(state, "p2").discard.map(({ uid }) => uid)).toEqual(expect.arrayContaining(["x1", "x2"]));
        const forged = aria(state).hand.slice(1);
        expect(forged).toHaveLength(CARD_GAMBLE_STOLEN);
        for (const { cardId } of forged) {
          const { rarity, exclusive, relic } = CARD_CATALOG[cardId];
          expect({ rarity, exclusive: Boolean(exclusive), relic }).toEqual({
            rarity: CARD_CATALOG.blindJustice.rarity,
            exclusive: false,
            relic: false,
          });
        }
        expect(events.filter(({ type }) => type === "cardForged")).toHaveLength(2);
      });

      it("still takes an ordinary card along with it", () => {
        const { state } = gamble(start(1, [own("x1"), ...theirs("p2", 1)]), 5);
        expect(aria(state).hand).toHaveLength(3);
        expect(aria(state).hand).toContainEqual(at(theirs("p2", 1), 0));
      });

      it("with a full hand, both forgeries wait, and no discard is told after the prompt opens", () => {
        const { state, events } = gamble(start(HAND_LIMIT, [own("x1"), own("x2")]), 5);
        expect(state.pendingDiscard).toMatchObject({ playerId: "p1", queued: [{ playerId: "p1" }] });
        const types = events.map(({ type }) => type);
        expect(types.lastIndexOf("cardDiscarded")).toBeLessThan(types.indexOf("discardRequired"));
      });

      it("a loss still hands the card over as it is", () => {
        const { state } = gamble(table([theirs("p1", 1), [own("x1")], []]), 1);
        expect(playerOf(state, "p2").hand).toContainEqual(own("x1"));
      });
    });

    it("never throws a won card away: what doesn't fit a full hand waits for the player's discards", () => {
      const { state } = gamble(table([theirs("p1", HAND_LIMIT), theirs("p2", 3), []]), 5);
      expect(aria(state).hand).toHaveLength(HAND_LIMIT);
      expect(state.pendingDiscard).toMatchObject({ playerId: "p1", queued: [{ playerId: "p1" }] });

      // One discard per won card.
      const discardFirst = (from: GameState) => discard(from, "p1", at(aria(from).hand, 0).uid).state;
      const once = discardFirst(state);
      expect(once.pendingDiscard).toMatchObject({ playerId: "p1", queued: [] });
      const twice = discardFirst(once);
      expect(twice.pendingDiscard).toBeNull();
      expect(aria(twice).hand).toHaveLength(HAND_LIMIT);
      expect(aria(twice).hand.filter((card) => card.uid.startsWith("p2:"))).toHaveLength(2);
    });

    describe("the energy on the table", () => {
      const bet = (mine: number, rival: number, die: number) => {
        const start = withPlayers(table([theirs("p1", 2), theirs("p2", 4), []]), {
          p1: { energy: mine },
          p2: { energy: rival },
          p3: { energy: 5 },
        });
        return activate(start, "p1", { targetId: "p2" }, [die]);
      };

      it.each([3, 4, 5, 6])("a %i takes the opponent's energy along with the cards", (die) => {
        const { state, events } = bet(4, 6, die);
        const prize = die === CARD_GAMBLE_JACKPOT ? CARD_GAMBLE_JACKPOT_ENERGY : CARD_GAMBLE_ENERGY;
        expect(energies(state)).toEqual([4 + prize, 6 - prize, 5]);
        expect(handSizes(state)).toEqual([2 + CARD_GAMBLE_STOLEN, 2, 0]);
        expect(events).toContainEqual({
          type: "gambleEnergy",
          playerId: "p1",
          from: "p2",
          to: "p1",
          lost: prize,
          gained: prize,
        });
      });

      it.each([1, 2])("a %i hands the opponent energy along with the card", (die) => {
        const { state } = bet(4, 6, die);
        expect(energies(state)).toEqual([4 - CARD_GAMBLE_ENERGY, 6 + CARD_GAMBLE_ENERGY, 5]);
        expect(handSizes(state)).toEqual([1, 5, 0]);
      });

      it("an opponent with none to lose only hands over the cards", () => {
        const { state, events } = bet(4, 0, 5);
        expect(events.some(({ type }) => type === "gambleEnergy")).toBe(false);
        expect(handSizes(state)).toEqual([2 + CARD_GAMBLE_STOLEN, 2, 0]);
        expect(energies(state)).toEqual([4, 0, 5]);
      });

      it("moves what the loser has and never overfills the winner", () => {
        expect(energies(bet(4, 1, 5).state)).toEqual([5, 0, 5]);
        expect(energies(bet(MAX_ENERGY, 6, 5).state)).toEqual([MAX_ENERGY, 6 - CARD_GAMBLE_ENERGY, 5]);
      });
    });

    it("can't be used without the buy-in, not even for the lucky throw", () => {
      const start = table([[], theirs("p2", 4), []]);
      expect(abilityBlocker(aria(start))).toBe("NO_STAKE");
      const broke = (energy: number) => withPlayer(table([theirs("p1", 1), [], []]), "p1", { energy });
      expect(abilityBlocker(aria(broke(CARD_GAMBLE_ENERGY - 1)))).toBe("NO_STAKE");
      expect(abilityBlocker(aria(broke(CARD_GAMBLE_ENERGY)))).toBeNull();
      expectRuleError(() => activate(start, "p1", { targetId: "p2" }, [5]), "NO_STAKE");
      const guarded = withPlayers(start, { p2: { spectralArmour: 2 }, p3: { spectralArmour: 2 } });
      expectRuleError(() => activate(guarded, "p1", { power: "fortune" }, [5]), "NO_STAKE");
    });

    it("worn by the Warden, it asks for the same buy-in and pays the same", () => {
      const seat = newGame(TRAP_AND_CURSE_BOARD, { p1: "faceTheft", p2: "cardGamble" });
      const { warden } = aria(seat);
      const wearing = (hand: CardInstance[]) =>
        withPlayers(seat, {
          p1: { hand, energy: 4, warden: { ...warden, stolen: ["cardGamble"], stoleThisTurn: false } },
          p2: { hand: theirs("p2", 4), energy: 6 },
        });
      expect(stolenBlocker(aria(wearing([])), 0, false)).toBe("NO_STAKE");
      const { state } = send(
        wearing(theirs("p1", 1)),
        { type: "useStolenAbility", playerId: "p1", slot: 0, targetId: "p2" },
        [5],
      );
      expect(handSizes(state)).toEqual([1 + CARD_GAMBLE_STOLEN, 2]);
      expect(energies(state)).toEqual([4 + CARD_GAMBLE_ENERGY, 6 - CARD_GAMBLE_ENERGY]);
    });
  });
});
