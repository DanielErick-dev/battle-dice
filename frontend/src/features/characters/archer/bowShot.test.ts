import { describe, expect, it } from "vitest";
import { CHARACTERS } from "..";
import { bowShot } from "./bowShot";

const shots = { cast: { takeSeconds: 0.3, nockSeconds: 0.7, releaseSeconds: 2, lowerSeconds: 2.6 } };

describe("bowShot", () => {
  it("has the bow in her hand from the take until she lowers it", () => {
    expect(bowShot(shots, { clip: "cast", seconds: 0.2 })).toBeNull();
    expect(bowShot(shots, { clip: "cast", seconds: 0.3 })).toEqual({ beats: shots.cast, at: 0.3 });
    expect(bowShot(shots, { clip: "cast", seconds: 2.6 })).toBeNull();
  });

  it("is only for clips with a shot in them", () => {
    expect(bowShot(shots, { clip: "run", seconds: 1 })).toBeNull();
    expect(bowShot(shots, null)).toBeNull();
    expect(bowShot(undefined, { clip: "cast", seconds: 1 })).toBeNull();
  });

  it("looses the volley's arrow as the ability lands", () => {
    expect(CHARACTERS.archer.bow.cast.releaseSeconds).toBe(CHARACTERS.archer.castImpactSeconds);
  });
});
