import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD, POWER_TOURNAMENT_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { createBoard } from "@/game/domain/board/board";
import type { GameEvent } from "@/game/domain/core/events";
import { battleLogLine } from ".";

const { players } = createGame(
  CLASSIC_BOARD,
  [
    { id: "p1", name: "Morwen" },
    { id: "p2", name: "Bjorn" },
    { id: "p3", name: "Zarek" },
  ],
  { seed: 1 },
);

describe("tiles in the log", () => {
  it("numbers a realm's tiles within the realm, never past the board's last", () => {
    const board = createBoard(POWER_TOURNAMENT_BOARD);
    const hell = board.tracks.find((track) => track.realm === "infernal");
    const to = hell?.tiles[2] ?? 0;
    expect(to).toBeGreaterThan(board.finishTile);
    const trapped = { type: "trapTriggered", playerId: "p1", from: to, to } as unknown as GameEvent;
    expect(battleLogLine(trapped, players, board)?.text).toContain("casa 3 do Inferno");
    expect(battleLogLine({ ...trapped, to: 12 } as GameEvent, players, board)?.text).toMatch(/casa 12$/);
  });
});

describe("battle log lines", () => {
  it("names players by seat and character", () => {
    expect(battleLogLine({ type: "abilityUsed", playerId: "p1", ability: "beastCall" }, players)).toEqual({
      actor: "p1",
      text: "J1 (Morwen) usou Chamado das Feras",
    });
  });

  it("tells who trampled whom and how far back", () => {
    const line = battleLogLine(
      { type: "playerTrampled", playerId: "p3", by: "p2", tile: 10, path: [9, 8, 7, 6, 5, 4], seated: false },
      players,
    );
    expect(line).toEqual({ actor: "p2", text: "J2 (Bjorn) atropelou J3 (Zarek) e o mandou 6 casas para trás" });
  });

  it("spells out a roll's dice and bonus", () => {
    const line = battleLogLine({ type: "diceRolled", playerId: "p2", value: 11, dice: [4, 5], bonus: 2 }, players);
    expect(line?.text).toBe("J2 (Bjorn) rolou 11 (4 + 5 + 2)");
  });

  it("marks each new turn as a divider", () => {
    expect(battleLogLine({ type: "turnChanged", playerId: "p3" }, players)).toMatchObject({ divider: true });
  });

  it("leaves out walks and draws", () => {
    expect(battleLogLine({ type: "playerMoved", playerId: "p1", path: [2, 3] }, players)).toBeNull();
  });
});
