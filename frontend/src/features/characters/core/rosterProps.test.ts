import { describe, expect, it } from "vitest";
import { CHARACTER_IDS } from "..";
import { rareProps, rosterProps, wornProps } from "./rosterProps";
import { PROPS } from "./props";

describe("the roster's props", () => {
  it("lists each prop once, only for the characters playing", () => {
    expect(rosterProps(["themis", "themis", "monk"])).toEqual(["justiceSword", "scaleBeam", "scalePan", "greekColumn"]);
    expect(rosterProps([])).toEqual([]);
  });

  it("names props that exist", () => {
    const all = rosterProps(CHARACTER_IDS);
    for (const prop of all) expect(PROPS[prop]).toBeTruthy();
  });
});

describe("staged roster props", () => {
  it("splits worn props (first frame) from rare ones (background)", () => {
    expect(wornProps(["themis", "monk"])).toEqual(["justiceSword", "scaleBeam", "scalePan"]);
    expect(rareProps(["themis", "monk"])).toEqual(["greekColumn"]);
  });

  it("never lists a prop in both stages", () => {
    const worn = new Set(wornProps(CHARACTER_IDS));
    expect(rareProps(CHARACTER_IDS).filter((prop) => worn.has(prop))).toEqual([]);
  });
});
