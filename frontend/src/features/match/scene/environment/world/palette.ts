import { Color } from "three";
import { HEMI_GROUND, HEMI_SKY, SKY } from "../../realm/mix/palette";
import { daylight, hourAt, rainAt, sunHeight, twilight, wetnessAt } from "./clock";

/** The mortal world's look at one moment: what the sky, fog, fill lights and moon (or sun) take from the clock. */
export interface WorldLook {
  daylight: number;
  twilight: number;
  rain: number;
  wetness: number;
  horizon: Color;
  zenith: Color;
  hemiSky: Color;
  hemiGround: Color;
  keyColor: Color;
  keyIntensity: number;
  hemiIntensity: number;
  ambientIntensity: number;
}

const DAY = {
  horizon: new Color("#9db6cc"),
  zenith: new Color("#3a69a8"),
  hemiSky: new Color("#d6e4ff"),
  hemiGround: new Color("#4f4a38"),
  key: new Color("#fff1da"),
};
const DUSK = {
  horizon: new Color("#c4734a"),
  zenith: new Color("#2b3256"),
  hemiSky: new Color("#f2b38a"),
  key: new Color("#ffa866"),
};
/** Dawn is rosier and cooler than dusk; the hour after sunrise and before sunset goes gold; noon light is white. */
const DAWN = {
  horizon: new Color("#d6948f"),
  zenith: new Color("#39416b"),
  hemiSky: new Color("#e9b8b2"),
  key: new Color("#ffb3a0"),
};
const GOLDEN = { horizon: new Color("#e2ad74"), key: new Color("#ffc571"), hemiSky: new Color("#f3d2a6") };
const NOON_KEY = new Color("#fffaf0");
const STORM = { horizon: new Color("#4b535d"), zenith: new Color("#1d2228"), key: new Color("#b8c2cf") };
const MOON_KEY = new Color("#c6d1e6");

/** A look to fill each frame: its colours are its own, never the shared constants. */
export function createWorldLook(): WorldLook {
  return {
    daylight: 0,
    twilight: 0,
    rain: 0,
    wetness: 0,
    horizon: new Color(),
    zenith: new Color(),
    hemiSky: new Color(),
    hemiGround: new Color(),
    keyColor: new Color(),
    keyIntensity: 0,
    hemiIntensity: 0,
    ambientIntensity: 0,
  };
}

/** Night, then dawn's glow, day, dusk; a shower greys and dims whatever hour it falls in. */
export function lookAt(time: number, look: WorldLook): WorldLook {
  const hour = hourAt(time);
  const day = daylight(hour);
  const glow = twilight(hour);
  const rain = rainAt(time);
  look.daylight = day;
  look.twilight = glow;
  look.rain = rain;
  look.wetness = wetnessAt(time);
  const grey = rain * 0.75;
  // Twilight split into dawn (morning) and dusk; gold while the sun is low but up; white once it's high.
  const morning = hour < 12;
  const height = sunHeight(hour);
  const golden = Math.max(0, 1 - Math.abs(height - 0.2) / 0.17) * day;
  const noon = Math.max(0, (height - 0.55) / 0.45);
  look.horizon
    .copy(SKY.mortal.horizon)
    .lerp(DAY.horizon, day)
    .lerp(GOLDEN.horizon, golden * 0.45)
    .lerp(morning ? DAWN.horizon : DUSK.horizon, glow * 0.8);
  look.horizon.lerp(STORM.horizon, grey * (0.3 + day * 0.7));
  look.zenith
    .copy(SKY.mortal.zenith)
    .lerp(DAY.zenith, day)
    .lerp(morning ? DAWN.zenith : DUSK.zenith, glow * 0.6);
  look.zenith.lerp(STORM.zenith, grey * day);
  look.hemiSky
    .copy(HEMI_SKY.mortal)
    .lerp(DAY.hemiSky, day)
    .lerp(GOLDEN.hemiSky, golden * 0.35)
    .lerp(morning ? DAWN.hemiSky : DUSK.hemiSky, glow * 0.6);
  look.hemiGround.copy(HEMI_GROUND.mortal).lerp(DAY.hemiGround, day);
  look.keyColor
    .copy(MOON_KEY)
    .lerp(DAY.key, day)
    .lerp(NOON_KEY, noon)
    .lerp(GOLDEN.key, golden * 0.7)
    .lerp(morning ? DAWN.key : DUSK.key, glow * 0.7)
    .lerp(STORM.key, grey);
  const dim = 1 - rain * 0.45;
  look.keyIntensity = (2 + day * 1.4) * dim;
  look.hemiIntensity = (0.75 + day * 0.55) * (1 - rain * 0.2);
  look.ambientIntensity = 0.36 + day * 0.22;
  return look;
}
