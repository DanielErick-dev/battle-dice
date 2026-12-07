import { describe, expect, it } from "vitest";
import { hazeFor, mistFor, seaMistFor, focusReach } from "./atmosphereState";

describe("the air's mist and haze", () => {
  it("lies thickest at night and dawn, thin by day, thicker when wet, never past 1", () => {
    expect(mistFor(0, 0, 0)).toBeGreaterThan(mistFor(1, 0, 0));
    expect(mistFor(0.3, 1, 0)).toBeGreaterThan(mistFor(1, 0, 0));
    expect(mistFor(1, 0, 1)).toBeGreaterThan(mistFor(1, 0, 0));
    expect(mistFor(0, 1, 1)).toBe(1);
  });

  it("hazes the distance most by day and in rain, never past 1", () => {
    expect(hazeFor(1, 0)).toBeGreaterThan(hazeFor(0, 0));
    expect(hazeFor(0, 1)).toBeGreaterThan(hazeFor(0, 0));
    expect(hazeFor(1, 1)).toBe(1);
  });
});

describe("the sea mist", () => {
  it("rises at dawn, lingers faintly at night and is gone by day", () => {
    expect(seaMistFor(6, 0.2, 1)).toBeGreaterThan(seaMistFor(0, 0, 0));
    expect(seaMistFor(0, 0, 0)).toBeGreaterThan(0);
    expect(seaMistFor(13, 1, 0)).toBe(0);
    expect(seaMistFor(18, 0.2, 1)).toBeLessThan(seaMistFor(6, 0.2, 1));
  });
});

describe("the haze-free reach", () => {
  it("is where the camera's gaze meets the ground", () => {
    expect(focusReach(10, -0.5, 0)).toBeCloseTo(20);
    expect(focusReach(10, -1, 0)).toBeCloseTo(10);
  });

  it("falls back when the gaze never comes down", () => {
    expect(focusReach(10, 0.2, 3)).toBe(3);
    expect(focusReach(-1, -0.5, 3)).toBe(3);
  });
});
