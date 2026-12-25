// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CharacterClip } from "..";
import { playAct } from "./playAct";

describe("playAct", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const figure = (clip: CharacterClip = "showcase") => ({ current: clip });

  it("plays a one-shot, then rests", () => {
    const clip = figure();
    const rest = vi.fn(() => (clip.current = "showcase"));
    playAct(clip, "wave", 3, rest);
    expect(clip.current).toBe("wave");
    vi.advanceTimersByTime(2900);
    expect(rest).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(clip.current).toBe("showcase");
  });

  it("restarts the clip already playing", () => {
    const clip = figure("wave");
    playAct(clip, "wave", 3, () => {});
    expect(clip.current).toBe("idle");
    vi.advanceTimersByTime(100);
    expect(clip.current).toBe("wave");
  });

  it("leaves a loop running, and does nothing without the clip", () => {
    const clip = figure();
    const rest = vi.fn();
    playAct(clip, "defeat", 5, rest);
    vi.advanceTimersByTime(20_000);
    expect([clip.current, rest.mock.calls.length]).toEqual(["defeat", 0]);
    playAct(clip, "kiss", undefined, rest);
    expect(clip.current).toBe("defeat");
  });

  it("plays a loop for one round when asked", () => {
    const clip = figure();
    const rest = vi.fn();
    playAct(clip, "victory", 2, rest, true);
    vi.advanceTimersByTime(2100);
    expect(rest).toHaveBeenCalledOnce();
  });

  it("can be cut short", () => {
    const clip = figure();
    const rest = vi.fn();
    playAct(clip, "wave", 3, rest)();
    vi.advanceTimersByTime(5000);
    expect(rest).not.toHaveBeenCalled();
  });
});
