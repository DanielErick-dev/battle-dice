/** Machined parts: each builder returns one geometry per material, merged, so a whole link is a draw or two. */
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Euler,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ARM, RING, type Tool } from "./layout";

type Triple = readonly [number, number, number];

/** A part set in place; indices are dropped, since lathed, boxed and extruded shapes are merged together. */
function set(shape: BufferGeometry, at: Triple = [0, 0, 0], turn: Triple = [0, 0, 0]): BufferGeometry {
  const plain = shape.index ? shape.toNonIndexed() : shape;
  if (plain !== shape) shape.dispose();
  plain.applyMatrix4(
    new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)),
  );
  return plain;
}

function weld(parts: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return whole;
}

/** A plate between two rounded ends, `long` from one pivot to the other, lying along +Y with its thickness on X. */
function plate(long: number, low: number, high: number, thick: number): BufferGeometry {
  const outline = new Shape();
  outline.absarc(0, 0, low, Math.PI, 0, false);
  outline.lineTo(high, long);
  outline.absarc(0, long, high, 0, Math.PI, false);
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth: thick,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
    curveSegments: 14,
  })
    .translate(0, 0, -thick / 2)
    .rotateY(Math.PI / 2);
}

/** A drum across the joint. */
const drum = (radius: number, wide: number, at: Triple) =>
  set(new CylinderGeometry(radius, radius, wide, 28), at, [0, 0, Math.PI / 2]);

const lathe = (points: readonly (readonly [number, number])[], segments = 36) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    segments,
  );

export type Finish = "paint" | "steel" | "dark";
type Link = Partial<Record<Finish, BufferGeometry>>;

export interface ArmShapes {
  foot: Link;
  turret: Link;
  upper: Link;
  fore: Link;
  tool: Link;
}

export function armShapes(tool: Tool): ArmShapes {
  const { shoulder, upper, fore } = ARM;
  const bolts = Array.from({ length: 8 }, (_, bolt) => {
    const turn = (bolt / 8) * Math.PI * 2;
    return set(new CylinderGeometry(0.009, 0.009, 0.014, 6), [Math.cos(turn) * 0.142, 0.032, Math.sin(turn) * 0.142]);
  });
  return {
    foot: {
      dark: set(
        lathe([
          [0, 0.028],
          [0.15, 0.028],
          [0.165, 0.016],
          [0.165, 0],
        ]),
      ),
      steel: weld([...bolts, set(new CylinderGeometry(0.105, 0.115, 0.05, 36), [0, 0.05, 0])]),
    },
    turret: {
      paint: weld([
        set(
          lathe([
            [0, 0.17],
            [0.07, 0.165],
            [0.105, 0.12],
            [0.112, 0.08],
            [0.1, 0.07],
          ]),
        ),
        set(plate(0.13, 0.066, 0.058, 0.022), [0.062, shoulder - 0.13, 0]),
        set(plate(0.13, 0.066, 0.058, 0.022), [-0.062, shoulder - 0.13, 0]),
      ]),
      dark: weld([drum(0.036, 0.19, [0, shoulder, 0]), set(new BoxGeometry(0.1, 0.09, 0.09), [0, 0.16, -0.09])]),
    },
    upper: {
      paint: weld([
        set(plate(upper, 0.056, 0.043, 0.02), [0.032, 0, 0]),
        set(plate(upper, 0.056, 0.043, 0.02), [-0.032, 0, 0]),
      ]),
      steel: weld([
        // The ram that drives the elbow.
        set(new CylinderGeometry(0.011, 0.011, upper * 0.5, 14), [0, upper * 0.62, -0.062], [0.09, 0, 0]),
        drum(0.03, 0.1, [0, upper, 0]),
      ]),
      dark: weld([
        set(new CylinderGeometry(0.021, 0.023, upper * 0.46, 16), [0, upper * 0.3, -0.075], [0.03, 0, 0]),
        drum(0.045, 0.045, [0, 0, 0]),
        set(new CapsuleGeometry(0.012, upper * 0.72, 4, 8), [0.052, upper * 0.5, 0.018]),
      ]),
    },
    fore: {
      paint: weld([
        set(
          lathe(
            [
              [0.03, 0.06],
              [0.05, 0.09],
              [0.047, fore * 0.4],
              [0.03, fore * 0.8],
              [0.026, fore * 0.86],
            ],
            24,
          ),
        ),
        set(plate(0.1, 0.045, 0.035, 0.05)),
      ]),
      steel: weld([
        set(new CylinderGeometry(0.021, 0.021, 0.12, 18), [0, fore * 0.92, 0]),
        set(new TorusGeometry(0.043, 0.006, 8, 24), [0, fore * 0.46, 0], [Math.PI / 2, 0, 0]),
      ]),
      dark: weld([
        set(new CapsuleGeometry(0.01, fore * 0.62, 4, 8), [0, fore * 0.42, -0.056]),
        set(new CylinderGeometry(0.03, 0.03, 0.04, 18), [0, fore, 0], [0, 0, Math.PI / 2]),
      ]),
    },
    tool: tool === "torch" ? torch() : claw(),
  };
}

function torch(): Link {
  return {
    paint: set(new CylinderGeometry(0.027, 0.024, 0.055, 20), [0, 0.05, 0]),
    steel: set(
      lathe(
        [
          [0, 0.15],
          [0.005, 0.15],
          [0.009, 0.125],
          [0.017, 0.105],
          [0.02, 0.078],
        ],
        18,
      ),
    ),
    dark: set(new CapsuleGeometry(0.009, 0.06, 4, 8), [0.026, 0.07, 0]),
  };
}

function claw(): Link {
  const fingers = [0, 1, 2].flatMap((finger) => {
    const turn = (finger / 3) * Math.PI * 2;
    const at = (out: number, y: number): Triple => [Math.sin(turn) * out, y, Math.cos(turn) * out];
    return [
      set(new BoxGeometry(0.014, 0.06, 0.013), at(0.036, 0.095), [0.5, turn, 0]),
      set(new BoxGeometry(0.012, 0.055, 0.011), at(0.04, 0.143), [-0.42, turn, 0]),
    ];
  });
  return {
    paint: set(new CylinderGeometry(0.03, 0.025, 0.04, 20), [0, 0.05, 0]),
    steel: weld(fingers),
    dark: set(new CylinderGeometry(0.018, 0.018, 0.02, 16), [0, 0.078, 0]),
  };
}

/** The reactor ring, standing in the XY plane about its own middle; `spin` is what turns inside it. */
export function ringShapes(): {
  shell: BufferGeometry;
  coils: BufferGeometry;
  spin: BufferGeometry;
  feet: BufferGeometry;
} {
  const { radius, y } = RING;
  const upright: Triple = [Math.PI / 2, 0, 0];
  const around = (count: number, build: (turn: number) => BufferGeometry[]) =>
    Array.from({ length: count }, (_, index) => build((index / count) * Math.PI * 2)).flat();
  const profile = [
    [radius, -0.07],
    [radius + 0.02, -0.095],
    [radius + 0.13, -0.095],
    [radius + 0.17, -0.05],
    [radius + 0.17, 0.05],
    [radius + 0.13, 0.095],
    [radius + 0.02, 0.095],
    [radius, 0.07],
    [radius, -0.07],
  ] as const;
  return {
    shell: weld([
      set(lathe(profile, 96), [0, 0, 0], upright),
      // Plates clamped over the ring.
      ...around(8, (turn) => [
        set(
          new BoxGeometry(0.2, 0.17, 0.23),
          [Math.cos(turn) * (radius + 0.09), Math.sin(turn) * (radius + 0.09), 0],
          [0, 0, turn],
        ),
      ]),
    ]),
    coils: weld(
      around(40, (turn) => [
        set(
          new TorusGeometry(0.075, 0.011, 6, 14),
          [Math.cos(turn) * (radius + 0.09), Math.sin(turn) * (radius + 0.09), 0],
          [Math.PI / 2, turn, 0],
        ),
      ]),
    ),
    spin: weld([
      set(new TorusGeometry(radius - 0.05, 0.016, 10, 96)),
      ...around(24, (turn) => [
        set(
          new BoxGeometry(0.075, turn % 1 < 0.5 ? 0.05 : 0.09, 0.05),
          [Math.cos(turn) * (radius - 0.06), Math.sin(turn) * (radius - 0.06), 0],
          [0, 0, turn],
        ),
      ]),
    ]),
    feet: weld(
      [-1, 1].flatMap((side) => [
        set(plate(0.5, 0.1, 0.06, 0.16), [side * 0.78, -y + 0.02, 0], [0, Math.PI / 2, side * -0.28]),
        set(new BoxGeometry(0.34, 0.06, 0.32), [side * 0.8, -y + 0.02, 0]),
      ]),
    ),
  };
}

/** Half a drone's shell, over (1) or under (-1) the dark band round its middle. */
const bowl = (side: number) =>
  lathe(
    Array.from({ length: 13 }, (_, step) => {
      const turn = 0.12 + (step / 12) * (Math.PI / 2 - 0.12);
      return [Math.cos(turn) * 0.1, side * Math.sin(turn) * 0.1] as const;
    }).sort(([, a], [, b]) => b - a),
  );

/** A round little drone, its eye on +Z. */
export function droneShapes(): { shell: BufferGeometry; dark: BufferGeometry } {
  return {
    shell: weld([
      set(bowl(1)),
      set(bowl(-1)),
      ...[-1, 1].map((side) => set(plate(0.07, 0.03, 0.018, 0.012), [side * 0.118, -0.012, -0.01], [-0.5, 0, 0])),
    ]),
    dark: weld([
      set(new CylinderGeometry(0.093, 0.093, 0.03, 28)),
      set(new CylinderGeometry(0.046, 0.05, 0.03, 24), [0, 0.006, 0.084], [Math.PI / 2, 0, 0]),
      set(new CapsuleGeometry(0.0035, 0.07, 3, 6), [0.03, 0.12, -0.03], [-0.2, 0, -0.15]),
      drum(0.012, 0.25, [0, 0, 0]),
    ]),
  };
}
