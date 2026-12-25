import { expect, it } from "vitest";
import { parseTeamSize } from "./teamSize";

it("reads the team size, and nobody in a team for anything else", () => {
  expect(["2", "3", "4", "x", undefined].map(parseTeamSize)).toEqual([2, 3, 0, 0, 0]);
});
