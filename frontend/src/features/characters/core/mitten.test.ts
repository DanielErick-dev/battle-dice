import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { mittenFrame } from "./mitten";

// Arms hanging, thumbs to the front (+z): the palms face the thighs, whichever the hand.
const [knuckles, middle] = [new Vector3(0, -0.1, 0), new Vector3(0, -0.04, 0)];
const thumb = new Vector3(0, -0.05, 0.03);

describe("a hand without a bone for each finger", () => {
  it("knows its palm from its back on either side", () => {
    // Everyone faces +z, their left on +x.
    expect(mittenFrame(knuckles, middle, thumb, "Left").palm.x).toBeCloseTo(-1);
    expect(mittenFrame(knuckles, middle, thumb, "Right").palm.x).toBeCloseTo(1);
  });

  it("curls fingers and thumb over the palm", () => {
    for (const side of ["Left", "Right"] as const) {
      const { fingers, palm, curl, thumbCurl } = mittenFrame(knuckles, middle, thumb, side);
      const bent = fingers.clone().applyQuaternion(new Quaternion().setFromAxisAngle(curl, Math.PI / 2));
      expect(bent.dot(palm)).toBeCloseTo(1);
      const across = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().setFromAxisAngle(thumbCurl, Math.PI / 2));
      expect(across.dot(palm)).toBeCloseTo(1);
    }
  });
});
