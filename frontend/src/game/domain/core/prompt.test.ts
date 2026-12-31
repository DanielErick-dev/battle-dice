import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "../board/presets";
import { createGame } from "./engine";
import { promptedPlayer, type Prompts } from "./prompt";
import type { GameState } from "./state";

const state = createGame(CLASSIC_BOARD, [{ id: "p1", name: "A" }], { seed: 1 });

describe("whoever the match waits on", () => {
  it("is nobody while no question is open", () => {
    expect(promptedPlayer(state)).toBeNull();
  });

  // A new pending field that promptedPlayer misses would leave the server waiting on the wrong player.
  it("is the one asked, whichever question it is", () => {
    const questions = Object.keys(state).filter((key) => key.startsWith("pending")) as (keyof Prompts)[];
    expect(questions).toHaveLength(6);
    for (const question of questions) {
      const asked = { ...state, [question]: { playerId: "p2", owner: "p2" } } as unknown as GameState;
      expect(promptedPlayer(asked), question).toBe("p2");
    }
  });
});
