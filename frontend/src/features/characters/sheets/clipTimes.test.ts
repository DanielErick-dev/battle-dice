import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { akane } from "./akane";
import { auric } from "./auric";
import { fairy } from "./fairy";
import { monk } from "./monk";
import { themis } from "./themis";

/** The moments a Blender script names (`PLANTED, RISEN = 32, 78`), in seconds of the clip it bakes. */
function momentsOf(script: string) {
  const code = readFileSync(`scripts/blender/${script}.py`, "utf8");
  const fps = Number(/^FPS = (\d+)$/m.exec(readFileSync("scripts/blender/gesture.py", "utf8"))?.[1]);
  const moments: Record<string, number> = {};
  for (const [, names = "", frames = ""] of code.matchAll(/^([A-Z]+(?:, [A-Z]+)*) = (\d+(?:, \d+)*)$/gm)) {
    const at = frames.split(", ").map(Number);
    names.split(", ").forEach((name, index) => (moments[name] = (at[index] ?? NaN) / fps));
  }
  return moments;
}

// A clip rebaked with other timings must not leave its effects going off at the old ones.
describe("the effects' times on the sheets are the ones the Blender scripts bake", () => {
  it("Themis's sword", () => {
    const { PLANTED, RISEN, CAUGHT } = momentsOf("themis");
    expect(themis.introSword).toMatchObject({ plantSeconds: PLANTED, riseSeconds: RISEN, catchSeconds: CAUGHT });
    expect(themis.introVoice?.seconds).toBe(PLANTED);
  });

  it("Akane's flame", () => {
    const { LIT, BLOWN } = momentsOf("akane");
    expect(akane.gesture).toMatchObject({ litSeconds: LIT, blownSeconds: BLOWN });
  });

  it("the Fairy's breath", () => {
    expect(fairy.gesture).toMatchObject({ blownSeconds: momentsOf("fairy").BLOWN });
  });

  it("the Monk's stamp and strike", () => {
    const { STRUCK, STAMPED } = momentsOf("monk");
    expect(monk).toMatchObject({ introStrikeSeconds: STAMPED, castBeatSeconds: STRUCK });
  });

  it("Auric's coin", () => {
    const { FLICKED, CAUGHT } = momentsOf("auric");
    expect(auric.gesture).toMatchObject({ flickSeconds: FLICKED, catchSeconds: CAUGHT });
  });
});
