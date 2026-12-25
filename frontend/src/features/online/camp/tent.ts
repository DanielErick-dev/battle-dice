import { BufferGeometry, Float32BufferAttribute } from "three";

/** Cells of cloth down a slope and along the ridge: enough for the sag to look soft. */
const [DOWN, ALONG] = [14, 18];
const HALF_WIDTH = 0.72;
const HALF_LENGTH = 0.85;
/** How far the slopes and the ridge hang between the poles. */
const SLOPE_SAG = 0.07;
const RIDGE_SAG = 0.05;

/** An open tent's cloth, 1 tall on its base, its mouth towards +Z. */
export function tentCloth(): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  /** Down the slope and along the ridge (0 to 1), for the cloth's weave and seams (see canvasCloth). */
  const cloth: number[] = [];
  const grid = (
    columns: number,
    rows: number,
    at: (u: number, v: number) => [number, number, number],
    onCloth: (u: number, v: number) => [number, number] = (u, v) => [u, v],
  ) => {
    const first = positions.length / 3;
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        positions.push(...at(column / columns, row / rows));
        cloth.push(...onCloth(column / columns, row / rows));
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const corner = first + row * (columns + 1) + column;
        const below = corner + columns + 1;
        index.push(corner, below, corner + 1, corner + 1, below, below + 1);
      }
    }
  };
  // From the ridge (u = 0) to the pegs, front to back; pulled tight at the poles, loose between them.
  const slope = (side: number) => (u: number, v: number) => {
    const loose = Math.sin(Math.PI * v);
    const sag = Math.sin(Math.PI * u) * SLOPE_SAG * (0.4 + 0.6 * loose);
    const ridge = 1 - RIDGE_SAG * loose;
    return [side * (HALF_WIDTH * u - sag), ridge * (1 - u) - sag * 0.5, HALF_LENGTH * (1 - 2 * v)] as [
      number,
      number,
      number,
    ];
  };
  grid(DOWN, ALONG, slope(-1));
  grid(DOWN, ALONG, slope(1));
  // The back wall, a triangle whose edges lie on the slopes'.
  grid(
    DOWN,
    DOWN,
    (across, u) => {
      const [x, y, z] = slope(1)(u, 1);
      return [x * (across * 2 - 1), y, z];
    },
    (across, u) => [u, across],
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aCloth", new Float32BufferAttribute(cloth, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The poles crossing at each end of the ridge and the ridge pole: from, to. */
export const TENT_POLES: readonly (readonly [[number, number, number], [number, number, number]])[] = [
  ...[HALF_LENGTH, -HALF_LENGTH].flatMap((z) =>
    [-1, 1].map(
      (side) =>
        [
          [side * HALF_WIDTH, 0, z],
          [-side * HALF_WIDTH * 0.14, 1.14, z],
        ] as [[number, number, number], [number, number, number]],
    ),
  ),
  [
    [0, 1.02, HALF_LENGTH + 0.12],
    [0, 1.02, -HALF_LENGTH - 0.12],
  ],
];

/** Guy ropes from the ridge's ends to pegs in the ground: from, to. */
export const TENT_ROPES: typeof TENT_POLES = [HALF_LENGTH, -HALF_LENGTH].flatMap((z) =>
  [-1, 1].map(
    (side) =>
      [
        [0, 1.02, z],
        [side * HALF_WIDTH * 0.75, 0, z + Math.sign(z) * 0.62],
      ] as [[number, number, number], [number, number, number]],
  ),
);
