import { describe, expect, it } from "vitest";
import { createGame } from "@/game/domain/core/engine";
import { clearSavedMatch, loadSavedMatch, matchHref, sameSetup, saveMatch, type MatchSetup } from "./savedMatch";

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const SETUP: MatchSetup = {
  boardId: "classic",
  mapId: "island",
  characters: ["fairy", "kage"],
  bots: [1],
  hourglass: true,
};

describe("the saved match", () => {
  it("keeps the setup and the recording until it's cleared", () => {
    const storage = memoryStorage();
    const opening = createGame({ size: 30, effects: {} }, [{ id: "a", name: "A", ability: null }], { seed: 1 });
    saveMatch(SETUP, { opening, commands: [{ type: "rollDice", playerId: "a" }] }, storage);
    const saved = loadSavedMatch(storage);
    expect(saved?.setup).toEqual(SETUP);
    expect(saved?.recording.opening).toEqual(opening);
    expect(saved?.recording.commands).toHaveLength(1);
    clearSavedMatch(storage);
    expect(loadSavedMatch(storage)).toBeNull();
  });

  it("ignores something that isn't a save", () => {
    const storage = memoryStorage();
    storage.setItem("battle-dice:partida-salva", "{not json");
    expect(loadSavedMatch(storage)).toBeNull();
    storage.setItem("battle-dice:partida-salva", JSON.stringify({ version: 0 }));
    expect(loadSavedMatch(storage)).toBeNull();
  });

  it("tells the same setup apart from another, whatever the bot order", () => {
    expect(sameSetup(SETUP, { ...SETUP, bots: [1] })).toBe(true);
    expect(sameSetup(SETUP, { ...SETUP, characters: ["kage", "fairy"] })).toBe(false);
  });

  it("builds the match page's address", () => {
    expect(matchHref(SETUP, { resume: true })).toBe(
      "/partida?tabuleiro=classic&mapa=island&jogadores=fairy%2Ckage&bots=2&retomar=1",
    );
    expect(matchHref({ ...SETUP, bots: [], hourglass: false })).toBe(
      "/partida?tabuleiro=classic&mapa=island&jogadores=fairy%2Ckage&ampulheta=0",
    );
  });
});
