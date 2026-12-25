import { describe, expect, it } from "vitest";
import { LocalGameClient } from "@/game/application/localGameClient";
import { botMove } from "@/game/domain/bots/simpleBot";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { replaysTheSame } from "./playable";
import { rosterFromPlayers } from "./roster";

async function finishedMatch() {
  const players = [
    { id: "p1", name: "Aria" },
    { id: "p2", name: "Bran" },
  ];
  const client = new LocalGameClient(createGame(CLASSIC_BOARD, players, { seed: 3 }));
  while (client.current.status !== "finished") {
    const move = players.map(({ id }) => botMove(client.current, id)).find((command) => command !== null);
    if (!move) throw new Error("stuck");
    await client.send(move);
  }
  return client;
}

describe("replaysTheSame", () => {
  it("accepts a recording that survived a trip through JSON, and nothing the rules now refuse", async () => {
    const { recording, current } = await finishedMatch();
    const stored = JSON.parse(JSON.stringify(recording)) as typeof recording;
    expect(replaysTheSame(stored, current.winnerId)).toBe(true);
    expect(replaysTheSame(stored, "someone else")).toBe(false);
    expect(replaysTheSame({ ...stored, commands: [{ type: "rollDice", playerId: "p2" }] }, "p1")).toBe(false);
  });
});

describe("rosterFromPlayers", () => {
  it("reads the character from the id and keeps the player's own name", () => {
    expect(rosterFromPlayers([{ id: "p1:archer", name: "Ana", team: 1 }])).toMatchObject([
      { id: "p1:archer", name: "Ana", character: "archer", team: 1 },
    ]);
  });
});
