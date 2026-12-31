import { describe, expect, it } from "vitest";
import { rareProps, rosterProps, wornProps } from "./rosterProps";
import { PROPS } from "./props";

describe("the roster's props", () => {
  it("lists each prop once, only for the characters playing", () => {
    expect(rosterProps(["themis", "themis", "monk"])).toEqual(["justiceSword", "scaleBeam", "scalePan", "greekColumn"]);
    expect(rosterProps([])).toEqual([]);
  });

  it("names props that exist", () => {
    const all = rosterProps([
      "archer",
      "bjorn",
      "fairy",
      "kage",
      "necromancer",
      "seraphiel",
      "themis",
      "vinicius",
      "morwen",
      "zarek",
      "zephyr",
    ]);
    for (const prop of all) expect(PROPS[prop]).toBeTruthy();
  });
});

describe("staged roster props", () => {
  it("splits worn props (first frame) from rare ones (background)", () => {
    expect(wornProps(["themis", "monk"])).toEqual(["justiceSword", "scaleBeam", "scalePan"]);
    expect(rareProps(["themis", "monk"])).toEqual(["greekColumn"]);
  });

  it("never lists a prop in both stages", () => {
    const everyone = [
      "archer",
      "bjorn",
      "fairy",
      "kage",
      "necromancer",
      "seraphiel",
      "themis",
      "vinicius",
      "morwen",
      "zarek",
      "zephyr",
    ] as const;
    const worn = new Set(wornProps(everyone));
    expect(rareProps(everyone).filter((prop) => worn.has(prop))).toEqual([]);
  });
});
