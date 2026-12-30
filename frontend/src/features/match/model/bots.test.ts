import { afterEach, describe, expect, it, vi } from "vitest";
import { rosterOf } from "@/features/characters";
import { botThinkMs } from "./bots";
import { createLocalMatch } from "./createLocalMatch";

afterEach(() => vi.useRealTimers());

describe("computer players", () => {
  it("play a whole match on their own when every seat is a bot", async () => {
    vi.useFakeTimers();
    const match = createLocalMatch({ size: 20, effects: {} }, rosterOf(["morwen", "zarek"]), { bots: [0, 1] });
    await match.store.open();
    const stop = match.startBots();
    for (let tick = 0; tick < 400 && match.store.getSnapshot()?.winnerId == null; tick++) {
      await vi.advanceTimersByTimeAsync(5000);
    }
    expect(match.store.getSnapshot()?.winnerId).not.toBeNull();
    stop();
    match.store.close();
  });
});

describe("botThinkMs", () => {
  it("thinks at the normal pace at 1× and never slower", () => {
    expect(botThinkMs(1)).toBe(700);
    expect(botThinkMs(0.5)).toBe(700);
  });

  it("hurries with the playback speed", () => {
    expect(botThinkMs(2)).toBe(350);
    expect(botThinkMs(6)).toBeCloseTo(700 / 6);
  });
});
