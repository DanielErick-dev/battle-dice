import { describe, expect, it } from "vitest";
import { parseBotSeats } from "./botSeats";

describe("parseBotSeats", () => {
  it("turns 1-based seat numbers into 0-based seats", () => {
    expect(parseBotSeats("2,3", 3)).toEqual([1, 2]);
  });

  it("drops empty, unknown and out-of-range entries", () => {
    expect(parseBotSeats("", 4)).toEqual([]);
    expect(parseBotSeats("0,x,2.5,5,4", 4)).toEqual([3]);
  });
});
