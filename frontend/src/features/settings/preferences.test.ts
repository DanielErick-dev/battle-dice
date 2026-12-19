// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasSeenAbility, markAbilitySeen, preferences } from "./preferences";

describe("preferences", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => void vi.restoreAllMocks());

  it("remember what was chosen and tell whoever is listening", () => {
    const listener = vi.fn();
    const stop = preferences.muted.subscribe(listener);
    preferences.muted.set(true);
    expect(preferences.muted.get()).toBe(true);
    expect(window.localStorage.getItem("battle-dice:muted")).toBe("1");
    stop();
    preferences.muted.set(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("ignore anything stored that makes no sense", () => {
    const stored: [keyof typeof preferences, string, string][] = [
      ["soundVolume", "battle-dice:sound-volume", "7"],
      ["musicVolume", "battle-dice:music-volume", ""],
      ["board", "battle-dice:board", "nowhere"],
      ["map", "battle-dice:map", "nowhere"],
      ["effectsQuality", "battle-dice:effects-quality", "ultra"],
      ["level", "battle-dice:level", "-3"],
    ];
    for (const [name, key, value] of stored) {
      window.localStorage.setItem(key, value);
      expect(preferences[name].get(), name).toBe(preferences[name].fallback);
    }
  });

  it("forget the level when the link to the Organizador is gone", () => {
    preferences.level.set(7);
    expect(preferences.level.get()).toBe(7);
    preferences.level.set(null);
    expect(preferences.level.get()).toBeNull();
  });

  it("still work for this visit when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked");
    });
    preferences.players.set("monk");
    expect(preferences.players.get()).toBe("monk");
  });

  it("list each ability seen once", () => {
    expect(hasSeenAbility("levitate")).toBe(false);
    markAbilitySeen("levitate");
    markAbilitySeen("theVoid");
    markAbilitySeen("levitate");
    expect(preferences.seenAbilities.get()).toBe("levitate,theVoid");
    expect(hasSeenAbility("theVoid")).toBe(true);
  });
});
