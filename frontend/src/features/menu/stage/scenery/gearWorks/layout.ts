import { meshed, pitchRadius } from "./gears";

/** His dais, in stage units (he stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.55, lower: 1.8, step: 0.09 };

/** The great skeleton clock standing behind him: where its hands turn, and how far its hour ring reaches. */
export const CLOCK = { y: 1.22, z: -0.95, radius: 1.06, band: 0.16 };

/** The pendulum hung from the clock's middle, down behind his legs. */
export const PENDULUM = { length: 0.94, bob: 0.15 };

const TOOTH = 0.034;
/** The first wheel's teeth pass one by one, one a beat: all the others follow it. */
const DRIVER = { x: -0.5, y: 0.36, teeth: 26, spokes: 5 };
/** Each wheel leans on the one before `from` it, in `direction` (radians, up from its right). */
const FOLLOWERS = [
  { from: 0, direction: -0.42, teeth: 32, spokes: 6 },
  { from: 0, direction: -2.35, teeth: 15, spokes: 4 },
  { from: 2, direction: -1.2, teeth: 22, spokes: 5 },
  { from: 1, direction: -1.3, teeth: 14, spokes: 4 },
] as const;

export interface Wheel {
  x: number;
  y: number;
  teeth: number;
  spokes: number;
  /** The wheel driving it, and in which direction from that one it stands; the first has none. */
  from: number | null;
  direction: number;
}

/** The train of wheels inside the hour ring, about the clock's middle. */
export const TRAIN: readonly Wheel[] = FOLLOWERS.reduce<Wheel[]>(
  (train, { from, direction, teeth, spokes }) => {
    const driver = train[from]!;
    const apart = pitchRadius(driver.teeth, TOOTH) + pitchRadius(teeth, TOOTH);
    const [x, y] = [driver.x + Math.cos(direction) * apart, driver.y + Math.sin(direction) * apart];
    return [...train, { x, y, teeth, spokes, from, direction }];
  },
  [{ ...DRIVER, from: null, direction: 0 }],
);
export const TRAIN_TOOTH = TOOTH;

/** How far each wheel of the train is turned at `beat`. */
export function trainAt(beat: number): number[] {
  const turned: number[] = [];
  for (const { from, direction, teeth } of TRAIN) {
    turned.push(
      from === null ? (beat * Math.PI * 2) / teeth : meshed(turned[from]!, TRAIN[from]!.teeth, teeth, direction),
    );
  }
  return turned;
}

/** Great wheels half sunk in the floor beside him, up out of it as time runs back; the right one mirrors the left. */
export const SUNKEN = { x: 1.16, y: 0.02, z: -0.28, turn: 0.5, teeth: 28, tooth: 0.046, spokes: 6 };
