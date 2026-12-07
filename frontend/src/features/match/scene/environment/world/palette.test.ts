import { describe, expect, it } from "vitest";
import { SKY } from "../../realm/mix/palette";
import { DAY_SECONDS } from "./clock";
import { createWorldLook, lookAt } from "./palette";

const samples = Array.from({ length: 96 }, (_, index) => (index / 96) * DAY_SECONDS);

describe("the world's look over a day", () => {
  it("is brighter and bluer at the sunniest moment than at the darkest", () => {
    const looks = samples.map((time) => lookAt(time, createWorldLook()));
    const day = looks.reduce((best, look) => (look.daylight > best.daylight ? look : best));
    const night = looks.reduce((best, look) => (look.daylight < best.daylight ? look : best));
    expect(day.daylight).toBeGreaterThan(night.daylight);
    expect(day.ambientIntensity).toBeGreaterThan(night.ambientIntensity);
    expect(day.zenith.b).toBeGreaterThan(night.zenith.b);
  });

  it("keeps every value finite and in range at every moment", () => {
    for (const time of samples) {
      const look = lookAt(time, createWorldLook());
      for (const colour of [look.horizon, look.zenith, look.hemiSky, look.hemiGround, look.keyColor]) {
        for (const channel of colour.toArray()) {
          expect(channel).toBeGreaterThanOrEqual(0);
          expect(channel).toBeLessThanOrEqual(1);
        }
      }
      expect(look.keyIntensity).toBeGreaterThan(0);
      expect(look.rain).toBeGreaterThanOrEqual(0);
      expect(look.rain).toBeLessThanOrEqual(1);
    }
  });

  it("fills the look it is given and never touches the shared palette", () => {
    const horizon = SKY.mortal.horizon.clone();
    const look = createWorldLook();
    expect(lookAt(samples[10]!, look)).toBe(look);
    lookAt(samples[50]!, look);
    expect(SKY.mortal.horizon.equals(horizon)).toBe(true);
  });
});
