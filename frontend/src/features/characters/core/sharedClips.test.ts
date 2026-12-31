import { describe, expect, it } from "vitest";
import { SHARED_CLIPS as LENT } from "../../../../scripts/characters/manifest.mjs";
import { SHARED_CLIPS } from "./clipPlayback";

describe("the clips lent to every body", () => {
  it("are the same in the game and in the build", () => {
    expect([...SHARED_CLIPS].sort()).toEqual(Object.keys(LENT).sort());
  });
});
