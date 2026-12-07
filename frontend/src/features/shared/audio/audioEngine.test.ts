import { describe, expect, it } from "vitest";
import { busVolume, type AudioMix } from "./audioEngine";

const MIX: AudioMix = { muted: false, musicEnabled: true, sound: 1, music: 1 };

describe("bus volume", () => {
  it("scales effects and voices by the sound slider, music and ambience by the music slider", () => {
    const mix = { ...MIX, sound: 0.5, music: 0.25 };
    expect(busVolume("sfx", mix)).toBeCloseTo(0.5);
    expect(busVolume("voice", mix)).toBeCloseTo(0.5);
    expect(busVolume("music", mix)).toBeCloseTo(0.32 * 0.25);
    expect(busVolume("ambience", mix)).toBeCloseTo(0.55 * 0.25);
  });

  it("silences everything when muted, and only music and ambience with the music off", () => {
    expect(busVolume("sfx", { ...MIX, muted: true })).toBe(0);
    expect(busVolume("sfx", { ...MIX, musicEnabled: false })).toBe(1);
    expect(busVolume("ambience", { ...MIX, musicEnabled: false })).toBe(0);
  });

  it("keeps a broken level from breaking the sound", () => {
    expect(busVolume("sfx", { ...MIX, sound: Number.NaN })).toBe(1);
    expect(busVolume("sfx", { ...MIX, sound: 3 })).toBe(1);
    expect(busVolume("sfx", { ...MIX, sound: -1 })).toBe(0);
  });
});
