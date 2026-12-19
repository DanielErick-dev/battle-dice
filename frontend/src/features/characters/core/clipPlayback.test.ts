import { describe, expect, it } from "vitest";
import type { CharacterClip } from "..";
import {
  clipToPlay,
  CROSSFADE_SECONDS,
  crossfadeSeconds,
  GESTURE_CROSSFADE_SECONDS,
  RUN_TO_SIT_CROSSFADE_SECONDS,
  HANDOVER_SECONDS,
  SETTLE_CROSSFADE_SECONDS,
  shownSeconds,
  SIT_CROSSFADE_SECONDS,
} from "./clipPlayback";

describe("blending clips", () => {
  it("settles slowly onto and off the chair, quickly straight from a run or out of the sit", () => {
    expect(crossfadeSeconds("sit", "rest")).toBe(CROSSFADE_SECONDS);
    expect(crossfadeSeconds("run", "rest")).toBe(RUN_TO_SIT_CROSSFADE_SECONDS);
    expect(crossfadeSeconds("idle", "rest")).toBe(SIT_CROSSFADE_SECONDS);
    expect(crossfadeSeconds("rest", "run")).toBe(SIT_CROSSFADE_SECONDS);
  });

  it("lets an intro, cast or landing settle into the next loop", () => {
    for (const from of ["intro", "cast", "land", "guard"] as const)
      expect(crossfadeSeconds(from, "idle")).toBe(SETTLE_CROSSFADE_SECONDS);
    expect(crossfadeSeconds("idle", "run")).toBe(CROSSFADE_SECONDS);
  });

  it("eases out of a big gesture into a stance, but runs off at once", () => {
    expect(crossfadeSeconds("punch", "idle")).toBe(GESTURE_CROSSFADE_SECONDS);
    expect(crossfadeSeconds("knocked", "land")).toBe(GESTURE_CROSSFADE_SECONDS);
    expect(crossfadeSeconds("quake", "run")).toBe(CROSSFADE_SECONDS);
  });
});

describe("handing over to the next clip", () => {
  it("hands a one-shot over before its end, while the body still moves", () => {
    expect(shownSeconds("intro", 4)).toBeCloseTo(4 - HANDOVER_SECONDS);
    expect(shownSeconds("guard", 1)).toBeCloseTo(0.85);
  });

  it("keeps loops whole", () => {
    expect(shownSeconds("idle", 7.8)).toBe(7.8);
  });
});

describe("the clip a model plays", () => {
  const has = (available: CharacterClip[]) => (clip: CharacterClip) => available.includes(clip);

  it("plays what's wanted when the model has it", () => {
    expect(clipToPlay("run", has(["idle", "run"]), "idle")).toBe("run");
  });

  it("idles for a missing showcase or float, and keeps the current clip for any other", () => {
    expect(clipToPlay("float", has(["idle", "run"]), "run")).toBe("idle");
    expect(clipToPlay("brake", has(["idle", "run"]), "run")).toBe("run");
    expect(clipToPlay("brake", has(["idle", "run"]), null)).toBe("idle");
  });

  it("shows off for a missing victory, or idles without a showcase either", () => {
    expect(clipToPlay("victory", has(["idle", "showcase", "victory"]), null)).toBe("victory");
    expect(clipToPlay("victory", has(["idle", "showcase"]), null)).toBe("showcase");
    expect(clipToPlay("victory", has(["idle"]), null)).toBe("idle");
  });
});
