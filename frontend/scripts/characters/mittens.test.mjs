import { expect, it } from "vitest";
import { bentAt } from "./mittens.mjs";

it("hands the fingers over from the palm to their two joints, never losing weight", () => {
  expect(bentAt(0, 0.1, 0.15, 0.03)).toEqual([1, 0, 0]);
  expect(bentAt(0.2, 0.1, 0.15, 0.03)).toEqual([0, 0, 1]);
  for (let far = 0; far < 0.2; far += 0.01)
    expect(bentAt(far, 0.1, 0.15, 0.03).reduce((sum, share) => sum + share)).toBeCloseTo(1);
});
