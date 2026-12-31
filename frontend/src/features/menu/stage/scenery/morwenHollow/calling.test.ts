import { describe, expect, it } from "vitest";
import { boilAt, droppedAt, howling, moonAt, snapAt } from "./calling";

describe("the hollow answering her staff", () => {
  it("is still until it strikes", () => {
    expect([moonAt(null), boilAt(null), droppedAt(null)]).toEqual([0, 0, 0]);
    expect(howling(null)).toBe(false);
  });

  it("raises the moon for good, and boils over only for a while", () => {
    expect(moonAt(9)).toBe(1);
    expect(boilAt(0.6)).toBeGreaterThan(0.95);
    expect(boilAt(9)).toBeLessThan(0.05);
  });

  it("drops the spider past its rest, then holds it there", () => {
    expect(Math.max(...[0.7, 0.8, 0.9, 1].map(droppedAt))).toBeGreaterThan(1);
    expect(droppedAt(8)).toBeCloseTo(1);
  });

  it("has the wolf howl once, and the frog snap now and then", () => {
    expect([0.5, 2, 5].map(howling)).toEqual([false, true, false]);
    expect([1, 7, 9, 13.5].map(snapAt)).toEqual([null, 1, null, 2]);
  });
});
