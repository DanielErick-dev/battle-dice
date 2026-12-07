import { describe, expect, it } from "vitest";
import { rosterProps } from "./rosterProps";
import { PROPS } from "./props";

describe("the roster's props", () => {
  it("lists each prop once, only for the characters playing", () => {
    expect(rosterProps(["themis", "themis", "monk"])).toEqual(["greekColumn", "scaleBeam", "scalePan", "justiceSword"]);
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
      "witch",
      "zarek",
      "zephyr",
    ]);
    for (const prop of all) expect(PROPS[prop]).toBeTruthy();
  });
});
