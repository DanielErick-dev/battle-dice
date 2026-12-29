import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CurtainMusic, FADE_MS, LINGER_MS, SCORE_LOOP_SECONDS } from "./curtainMusic";

function fakeEngine() {
  const listeners: (() => void)[] = [];
  return {
    unlock: vi.fn(),
    onRunning: vi.fn((listener: () => void) => {
      listeners.push(listener);
      return () => undefined;
    }),
    playSample: vi.fn(() => ({ played: Promise.resolve(true), stop: () => undefined })),
    setMuted: vi.fn(),
    dispose: vi.fn(),
    run: () => listeners.forEach((listener) => listener()),
  };
}

describe("the loading film's music", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("starts once the browser lets sound out, looping, and only once", () => {
    const engine = fakeEngine();
    new CurtainMusic(() => engine).hold();
    expect(engine.playSample).not.toHaveBeenCalled();
    engine.run();
    engine.run();
    expect(engine.playSample).toHaveBeenCalledExactlyOnceWith("/audio/charge.mp3", "music", 0, SCORE_LOOP_SECONDS);
  });

  it("plays on through the change of curtains", () => {
    const create = vi.fn(fakeEngine);
    const music = new CurtainMusic(create);
    const first = music.hold();
    first.release();
    vi.advanceTimersByTime(LINGER_MS - 1);
    expect(music.hold().engine).toBe(first.engine);
    vi.advanceTimersByTime(60_000);
    expect(create).toHaveBeenCalledOnce();
    expect(first.engine.dispose).not.toHaveBeenCalled();
  });

  it("fades out after the last curtain, then lets the engine go", () => {
    const engine = fakeEngine();
    const { release } = new CurtainMusic(() => engine).hold();
    release();
    release();
    vi.advanceTimersByTime(LINGER_MS);
    expect(engine.setMuted).toHaveBeenLastCalledWith(true);
    expect(engine.dispose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(FADE_MS);
    expect(engine.dispose).toHaveBeenCalledOnce();
  });
});
