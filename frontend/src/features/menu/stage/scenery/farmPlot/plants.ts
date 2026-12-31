import { BufferAttribute, BufferGeometry, Color, Vector3 } from "three";
import { seededRandom } from "@/game/domain/core/random";

const TAU = Math.PI * 2;

/** Gathers strips and tubes into one painted geometry. */
class Growth {
  private positions: number[] = [];
  private colours: number[] = [];
  private index: number[] = [];

  vertex(at: Vector3, colour: Color): number {
    this.positions.push(at.x, at.y, at.z);
    this.colours.push(colour.r, colour.g, colour.b);
    return this.positions.length / 3 - 1;
  }

  /** Rows of vertices sewn to one another; `closed` joins each row's ends. */
  sew(rows: number[][], closed = false) {
    for (let row = 1; row < rows.length; row++) {
      const [low, high] = [rows[row - 1]!, rows[row]!];
      for (let at = 0; at < low.length - (closed ? 0 : 1); at++) {
        const next = (at + 1) % low.length;
        this.index.push(low[at]!, high[at]!, low[next]!, low[next]!, high[at]!, high[next]!);
      }
    }
  }

  /** A round stalk through `path(t)`. */
  tube(
    path: (t: number) => Vector3,
    radius: (t: number) => number,
    shade: (t: number, side: number) => Color,
    steps: number,
    sides = 7,
  ) {
    const rows = Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps;
      const centre = path(t);
      return Array.from({ length: sides }, (_, side) => {
        const turn = (side / sides) * TAU;
        return this.vertex(
          centre.clone().add(new Vector3(Math.cos(turn) * radius(t), 0, Math.sin(turn) * radius(t))),
          shade(t, side),
        );
      });
    });
    this.sew(rows, true);
  }

  /** A leaf that leaves `root` turned `turn` round the stalk, along `path(t)` as (out, up), folded along its rib. */
  leaf(
    root: Vector3,
    turn: number,
    path: (t: number) => readonly [number, number],
    wide: (t: number) => number,
    shade: (t: number, side: number) => Color,
    { steps = 9, fold = 0.35, wave = 0 } = {},
  ) {
    const rows = Array.from({ length: steps + 1 }, (_, step) => {
      const t = step / steps;
      const [out, up] = path(t);
      return [-1, 0, 1].map((side) => {
        const across = side * wide(t);
        const lift = Math.abs(side) * wide(t) * fold + side * wave * Math.sin(t * 15) * wide(t);
        return this.vertex(
          new Vector3(
            root.x + Math.cos(turn) * out - Math.sin(turn) * across,
            root.y + up + lift,
            root.z + Math.sin(turn) * out + Math.cos(turn) * across,
          ),
          shade(t, side),
        );
      });
    });
    this.sew(rows);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.colours), 3));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
}

const mix = (from: Color, to: Color, share: number) => from.clone().lerp(to, Math.max(0, Math.min(1, share)));

/** A corn plant a unit tall: arching leaves with a pale rib, two ears in their husks, and a tassel. */
export function cornPlant(seed: number): BufferGeometry {
  const random = seededRandom(seed);
  const [stalk, deep, leaf, rib, dry, silk, grain] = [
    "#6f8a33",
    "#23461a",
    "#4c7d24",
    "#a5b765",
    "#b8a055",
    "#8a4a22",
    "#f0b92c",
  ].map((code) => new Color(code)) as [Color, Color, Color, Color, Color, Color, Color];
  const plant = new Growth();
  const bend = (t: number) => new Vector3(0.02 * Math.sin(t * 3), t * 0.86, 0.015 * Math.sin(t * 4 + 1));
  // Jointed: thicker and paler at each node.
  plant.tube(
    bend,
    (t) => 0.019 * (1 - 0.55 * t) * (1 + 0.16 * Math.max(0, Math.cos(t * TAU * 9)) ** 6),
    (t) => mix(stalk, rib, 0.6 * Math.max(0, Math.cos(t * TAU * 9)) ** 6),
    54,
  );
  for (let index = 0; index < 10; index++) {
    const up = 0.1 + index * 0.075;
    const turn = index * Math.PI + (random() - 0.5) * 0.9;
    const long = (0.4 - 0.022 * Math.abs(index - 4)) * (0.85 + random() * 0.3);
    const rise = 0.13 + random() * 0.08;
    const age = index < 2 ? 0.55 : 0;
    plant.leaf(
      bend(up / 0.86),
      turn,
      (t) => [long * (t - 0.18 * t * t), rise * Math.sin(t * 2.2) * 1.25 - 0.26 * t ** 2.6],
      (t) => 0.036 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * t)) ** 0.8,
      (t, side) => mix(side ? mix(deep, leaf, 0.35 + t * 0.6) : rib, dry, age * t + 0.35 * t ** 6),
      { steps: 12, fold: 0.42, wave: 0.28 },
    );
  }
  for (const [up, turn] of [
    [0.42, 0.7],
    [0.5, 3.6],
  ] as const) {
    const root = bend(up / 0.86);
    const out = new Vector3(Math.cos(turn) * 0.38, 1, Math.sin(turn) * 0.38).normalize();
    const at = (t: number) => root.clone().addScaledVector(out, 0.02 + t * 0.2);
    // The ear shows where its husk has opened at the top.
    plant.tube(
      at,
      (t) => 0.031 * Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7,
      (t, side) => (t > 0.52 ? mix(grain, dry, 0.25 * (side % 2)) : mix(leaf, rib, 0.45 + 0.3 * (side % 2))),
      16,
      10,
    );
    for (let husk = 0; husk < 4; husk++)
      plant.leaf(
        at(0.05),
        turn + husk * 1.57,
        (t) => [0.03 + 0.03 * Math.sin(t * 2.6) + 0.055 * t, t * 0.17],
        (t) => 0.026 * Math.sin(Math.PI * (0.2 + 0.78 * t)),
        (t, side) => mix(side ? leaf : rib, dry, t * 0.5),
        { steps: 6, fold: -0.3 },
      );
    for (let hair = 0; hair < 6; hair++)
      plant.leaf(
        at(0.96),
        hair * 1.05,
        (t) => [0.045 * t, 0.03 * t - 0.06 * t * t],
        () => 0.002,
        () => silk,
        { steps: 3 },
      );
  }
  for (let spray = 0; spray < 9; spray++) {
    const turn = spray * 2.4;
    const lean = spray ? 0.05 + 0.02 * (spray % 3) : 0;
    plant.leaf(
      bend(0.98),
      turn,
      (t) => [lean * t * 1.6, 0.2 * t - lean * t * t],
      (t) => 0.0055 * (1 + 0.6 * Math.sin(t * 40)),
      () => mix(dry, grain, random() * 0.5),
      { steps: 8 },
    );
  }
  return plant.build();
}

/** A sunflower a unit tall, its face towards +Z and a little up. */
export function sunflower(seed: number): BufferGeometry {
  const random = seededRandom(seed);
  const [stalk, deep, leaf, rib, gold, amber, seedDark, seedPale] = [
    "#64812f",
    "#24451a",
    "#4a7a26",
    "#9fb45c",
    "#ffc219",
    "#d97a08",
    "#22130a",
    "#7a4a1a",
  ].map((code) => new Color(code)) as [Color, Color, Color, Color, Color, Color, Color, Color];
  const plant = new Growth();
  const stem = (t: number) => new Vector3(0.015 * Math.sin(t * 4), t * 0.86, 0.05 * t ** 5);
  plant.tube(
    stem,
    (t) => 0.017 * (1 - 0.35 * t),
    (t) => mix(stalk, rib, t * 0.4),
    18,
  );
  for (let index = 0; index < 7; index++) {
    const long = 0.23 - 0.018 * index;
    plant.leaf(
      stem(0.16 + index * 0.105),
      index * 2.4 + random() * 0.5,
      (t) => [0.02 + long * t, 0.09 * Math.sin(t * 2.4) - 0.13 * t ** 2.4],
      (t) => 0.082 * Math.sin(Math.PI * Math.min(1, t ** 0.72 * 0.97 + 0.03)) * (1 - 0.04 * index),
      (t, side) => (side ? mix(deep, leaf, 0.3 + 0.7 * t) : rib),
      { steps: 9, fold: 0.22, wave: 0.12 },
    );
  }
  // The head: `face` lays (across, along, out) on its tilted disc.
  const heart = stem(1).add(new Vector3(0, 0.03, 0.02));
  const nod = 0.28;
  const face = (x: number, y: number, out: number) =>
    new Vector3(
      heart.x + x,
      heart.y + y * Math.cos(nod) + out * Math.sin(nod),
      heart.z + out * Math.cos(nod) - y * Math.sin(nod),
    );
  const radius = 0.075;
  // Seeds in rings, domed, paler towards the rim.
  const rings = Array.from({ length: 9 }, (_, ring) =>
    Array.from({ length: 40 }, (_, side) => {
      const reach = (ring / 8) * radius;
      const turn = ((side + (ring % 2) * 0.5) / 40) * TAU;
      const bump = 0.004 * ((side + ring) % 2);
      const tone = mix(seedDark, seedPale, (ring / 8) ** 2 * (0.4 + 0.6 * ((side + ring) % 2)));
      return plant.vertex(
        face(Math.cos(turn) * reach, Math.sin(turn) * reach, 0.03 - 0.02 * (ring / 8) ** 2 + bump),
        tone,
      );
    }),
  );
  plant.sew(rings, true);
  const back = Array.from({ length: 4 }, (_, ring) =>
    Array.from({ length: 24 }, (_, side) => {
      const turn = (side / 24) * TAU;
      const reach = radius * 1.04 * (1 - (ring / 3) ** 2 * 0.85);
      return plant.vertex(face(Math.cos(turn) * reach, Math.sin(turn) * reach, 0.008 - ring * 0.014), leaf);
    }),
  );
  plant.sew(back.reverse(), true);
  for (const [row, count] of [
    [0, 21],
    [1, 21],
  ] as const)
    for (let petal = 0; petal < count; petal++) {
      const turn = ((petal + row * 0.5) / count) * TAU + (random() - 0.5) * 0.08;
      const long = (0.105 - row * 0.008) * (0.88 + random() * 0.24);
      const curl = (random() - 0.35) * 0.035;
      const rows = Array.from({ length: 6 }, (_, step) => {
        const t = step / 5;
        const reach = radius * 0.9 + long * t;
        const wide = 0.017 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * t)) ** 0.75;
        return [-1, 0, 1].map((side) =>
          plant.vertex(
            face(
              Math.cos(turn) * reach - Math.sin(turn) * side * wide,
              Math.sin(turn) * reach + Math.cos(turn) * side * wide,
              0.008 - row * 0.008 + 0.02 * Math.sin(t * 2) + curl * t * t + Math.abs(side) * wide * 0.3,
            ),
            mix(amber, gold, 0.25 + t * 1.1 - (side ? 0 : 0.15)),
          ),
        );
      });
      plant.sew(rows);
    }
  return plant.build();
}
