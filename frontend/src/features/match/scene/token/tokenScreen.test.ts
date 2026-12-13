import { describe, expect, it } from "vitest";
import { ndcToCss, type ScreenPoint } from "./tokenScreen";

describe("ndcToCss", () => {
  const out: ScreenPoint = { x: 0, y: 0 };

  it("maps the NDC corners and centre onto CSS pixels with y pointing down", () => {
    expect(ndcToCss({ x: -1, y: 1, z: 0 }, 800, 600, out)).toBe(true);
    expect(out).toEqual({ x: 0, y: 0 });
    ndcToCss({ x: 1, y: -1, z: 0 }, 800, 600, out);
    expect(out).toEqual({ x: 800, y: 600 });
    ndcToCss({ x: 0, y: 0, z: 0.5 }, 800, 600, out);
    expect(out).toEqual({ x: 400, y: 300 });
  });

  it("rejects points behind the camera or past the far plane without touching out", () => {
    out.x = 7;
    out.y = 9;
    expect(ndcToCss({ x: 0, y: 0, z: 1.2 }, 800, 600, out)).toBe(false);
    expect(ndcToCss({ x: 0, y: 0, z: -1.5 }, 800, 600, out)).toBe(false);
    expect(ndcToCss({ x: 0, y: 0, z: Number.NaN }, 800, 600, out)).toBe(false);
    expect(out).toEqual({ x: 7, y: 9 });
  });
});
