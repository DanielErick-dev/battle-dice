import { describe, expect, it } from "vitest";
import { seraphielBlessing } from "./blessing";
import { ECHO_EVERY } from "./cards";
import { BLESSING_TURNS, TIMED_BLESSINGS } from "../../board/blessings";
import { DIVINE_CARDS } from "../../cards/catalog";
import { HAND_LIMIT } from "../../cards/hand";
import { playerIn } from "../../core/draft";
import { copies, draftOf, eventsOfType, newGame, playerOf, withPlayer } from "../../testing";
import type { BoardDefinition } from "../../board/board";
import type { AbilityId } from "../../abilities/ability";
import type { GameState, Player } from "../../core/state";
import type { RandomSource } from "../../core/random";

/** Heaven's portal at 10, its track from 41. */
const BOARD: BoardDefinition = { size: 40, effects: { 10: { kind: "portal", to: 20, realm: "celestial" } } };
const HEAVEN_FIRST = 41;

/** Draws below one half hand a heaven card; from one half up, a timed blessing. */
const CARD_DRAW: RandomSource = () => 0.1;
const BLESSING_DRAW: RandomSource = () => 0.9;

const game = (patch: Partial<Player> = {}, ability: AbilityId = "seraphielBlessing"): GameState =>
  withPlayer(newGame(BOARD, { seraph: ability, rival: null }), "seraph", { position: 5, hand: [], ...patch });

function blessed(state: GameState, random: RandomSource) {
  const draft = draftOf(state, random);
  seraphielBlessing(draft, "seraph");
  return { draft, seraph: playerIn(draft, "seraph") };
}

describe("seraphielBlessing", () => {
  it("hands a heaven card on one side of the coin", () => {
    const { seraph } = blessed(game(), CARD_DRAW);
    expect(seraph.hand).toHaveLength(1);
    expect(DIVINE_CARDS).toContain(seraph.hand[0]?.cardId);
    expect(seraph.blessings).toEqual([]);
  });

  it("asks for a discard when the heaven card comes to a full hand", () => {
    const { draft } = blessed(game({ hand: copies("windStep", HAND_LIMIT, "h") }), CARD_DRAW);
    expect(draft.overflow).toHaveLength(1);
  });

  it("grants a timed blessing on the other", () => {
    const { draft, seraph } = blessed(game(), BLESSING_DRAW);
    const kind = TIMED_BLESSINGS[Math.floor(0.9 * TIMED_BLESSINGS.length)];
    expect(seraph.blessings).toEqual([{ kind, turnsLeft: BLESSING_TURNS, fresh: true }]);
    expect(eventsOfType(draft.events, "blessingReceived")).toEqual([
      { type: "blessingReceived", playerId: "seraph", blessing: kind, tile: 5, energyGained: 0 },
    ]);
    expect(seraph.hand).toEqual([]);
  });

  it("lets him pick the blessing himself inside heaven", () => {
    const { draft, seraph } = blessed(game({ position: HEAVEN_FIRST + 2 }), CARD_DRAW);
    expect(draft.pendingGrace).toEqual({ tile: HEAVEN_FIRST + 2, offer: "blessing" });
    expect(seraph.hand).toEqual([]);
    expect(seraph.blessings).toEqual([]);
  });

  it(`counts towards his Celestial Echo, woken every ${ECHO_EVERY} uses`, () => {
    const uses = ECHO_EVERY - 1;
    const start = game();
    const state = withPlayer(start, "seraph", { seraph: { ...playerOf(start, "seraph").seraph, uses } });
    const { draft, seraph } = blessed(state, BLESSING_DRAW);
    expect(seraph.seraph).toMatchObject({ uses: ECHO_EVERY, echo: true });
    expect(draft.events).toContainEqual({ type: "echoReady", playerId: "seraph" });
  });

  it("counts nothing for whoever else wields it (a Warden's stolen copy)", () => {
    const start = game({}, "faceTheft");
    const { seraph } = blessed(start, BLESSING_DRAW);
    expect(seraph.seraph).toEqual(playerOf(start, "seraph").seraph);
    expect(seraph.blessings).toHaveLength(1);
  });
});
