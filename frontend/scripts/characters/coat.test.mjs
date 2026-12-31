import { describe, expect, it } from "vitest";
import { nearestCloth } from "./coat.mjs";

const empty = { n: 0 };

describe("nearestCloth", () => {
  it("places a joint by its own row, then up or down its strip, then by the next strip with cloth", () => {
    const [own, above, beside] = [{ n: 3 }, { n: 1 }, { n: 2 }];
    expect(nearestCloth([[above, own]], 0, 1)).toBe(own);
    expect(
      nearestCloth(
        [
          [above, empty],
          [empty, beside],
        ],
        0,
        1,
      ),
    ).toBe(above);
    expect(
      nearestCloth(
        [
          [empty, empty],
          [empty, beside],
        ],
        0,
        0,
      ),
    ).toBe(beside);
  });
});
