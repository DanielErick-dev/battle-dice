import { describe, expect, it } from "vitest";
import { CHARACTERS, type CharacterDefinition } from "@/features/characters";
import { introSchedule } from "./introSchedule";

const cues = (beats: { cue: string }[]) => beats.map(({ cue }) => cue);

describe("the menu intro's schedule", () => {
  it("goes straight to the showcase without an intro", () => {
    expect(introSchedule({}, 0)).toEqual([
      { at: 0, cue: "introEnd" },
      { at: 0, cue: "showcase" },
    ]);
    expect(introSchedule({ introBending: true, introVoice: { src: "x", seconds: 1 } }, 0)).toHaveLength(2);
  });

  it("hands over to the showcase as the intro ends", () => {
    expect(introSchedule({}, 2.5)).toEqual([
      { at: 2500, cue: "introEnd" },
      { at: 2500, cue: "showcase" },
    ]);
  });

  it("times the sword and the voice to the intro's speed", () => {
    const beats = introSchedule(
      {
        introSpeed: 2,
        introVoice: { src: "v", seconds: 1 },
        introKiss: { seconds: 2 },
        introSword: { plantSeconds: 3, trembleSeconds: 3.5, riseSeconds: 3.8, catchSeconds: 4 },
      },
      5,
    );
    expect(beats.filter(({ cue }) => cue !== "introEnd" && cue !== "showcase")).toEqual([
      { at: 500, cue: "voice" },
      { at: 1000, cue: "kiss" },
      { at: 1500, cue: "swordPlant" },
    ]);
  });

  it("pours only when the pour starts before the intro ends, tip → pour → smoke → done", () => {
    expect(cues(introSchedule({ introPourSeconds: 6 }, 5))).toEqual(["introEnd", "showcase"]);
    const pour = introSchedule({ introPourSeconds: 1 }, 5).slice(2);
    expect(cues(pour)).toEqual(["tip", "pour", "smoke", "pourEnd"]);
    expect(pour.map(({ at }) => at)).toEqual([...pour.map(({ at }) => at)].sort((a, b) => a - b));
  });

  it("sounds each of the four elements once, and thunder at the stamp", () => {
    const bent = introSchedule({ introBending: true }, 8).filter(({ cue }) => cue === "bend");
    expect(new Set(bent.map(({ element }) => element)).size).toBe(4);
    expect(introSchedule({ introStrikeSeconds: 3, introSpeed: 2 }, 8)).toContainEqual({ at: 1500, cue: "thunder" });
  });

  it("has every beat of every character inside the intro or at its end", () => {
    for (const character of Object.values<CharacterDefinition>(CHARACTERS)) {
      for (const { at } of introSchedule(character, 30)) expect(at).toBeLessThanOrEqual(30000);
    }
  });
});
