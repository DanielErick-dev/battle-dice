import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** Black marble, wine-dark in its depths, with fine pale and red veins. */
export const MARBLE: CanvasLook = {
  size: 1024,
  seed: 71,
  draw: (context, size, random) => {
    context.fillStyle = "#1a1518";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 40; index++)
      blot(context, random() * size, random() * size, size * (0.08 + random() * 0.16), "rgba(60,20,34,0.14)");
    for (let index = 0; index < 26; index++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = index % 3 ? `rgba(214,190,196,${0.08 + random() * 0.16})` : "rgba(170,34,58,0.34)";
      context.lineWidth = 0.6 + random() * 1.6;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 26; step++) {
        heading += (random() - 0.5) * 0.9;
        x += Math.cos(heading) * size * 0.022;
        y += Math.sin(heading) * size * 0.022;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

type Stroke = readonly (readonly [number, number])[];
/** Angular runes as strokes in a box from -1 to 1, y up. */
const RUNES: readonly (readonly Stroke[])[] = [
  [
    [
      [-0.6, -1],
      [-0.6, 1],
    ],
    [
      [-0.6, 0.2],
      [0.8, 0.9],
    ],
    [
      [-0.6, -0.4],
      [0.8, 0.3],
    ],
  ],
  [
    [
      [-0.7, -1],
      [-0.7, 0.9],
      [0.7, 0.2],
      [0.7, -1],
    ],
  ],
  [
    [
      [-0.6, -1],
      [-0.6, 1],
    ],
    [
      [-0.6, 0.6],
      [0.7, 0],
      [-0.6, -0.6],
    ],
  ],
  [
    [
      [-0.6, -1],
      [-0.6, 1],
      [0.6, 0.5],
      [-0.6, 0],
      [0.7, -1],
    ],
  ],
  [
    [
      [0.6, 1],
      [-0.6, 0],
      [0.6, -1],
    ],
  ],
  [
    [
      [-0.8, -1],
      [0.8, 1],
    ],
    [
      [-0.8, 1],
      [0.8, -1],
    ],
  ],
  [
    [
      [-0.7, -1],
      [-0.7, 1],
      [0.7, -0.2],
    ],
    [
      [0.7, 1],
      [0.7, -1],
    ],
  ],
  [
    [
      [0, -1],
      [0, 1],
    ],
    [
      [-0.8, 0.3],
      [0, 1],
      [0.8, 0.3],
    ],
  ],
  [
    [
      [0, -1],
      [0, 1],
    ],
    [
      [-0.8, 1],
      [0, 0.1],
      [0.8, 1],
    ],
  ],
  [
    [
      [0, 1],
      [0.8, 0],
      [0, -1],
      [-0.8, 0],
      [0, 1],
    ],
  ],
  [
    [
      [-0.6, 1],
      [-0.6, 0.1],
      [0.6, -0.1],
      [0.6, -1],
    ],
  ],
  [
    [
      [-0.8, -1],
      [-0.8, 1],
      [0.8, -1],
      [0.8, 1],
      [-0.8, -1],
    ],
  ],
];

/** The mask of the gold set in it: rings, a twelve-petalled rose and a band of runes, white on black. */
export const INLAY: CanvasLook = {
  size: 1024,
  seed: 5,
  linear: true,
  draw: (context, size, random) => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(size / 2, size / 2);
    context.strokeStyle = "#fff";
    const half = size / 2;
    const ring = (radius: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    };
    ring(0.97, 5);
    ring(0.93, 2);
    ring(0.79, 2);
    ring(0.75, 4);
    ring(0.24, 3);
    for (let petal = 0; petal < 12; petal++) {
      // Six wide petals, and six slighter ones between them.
      const [reach, wide, line] = petal % 2 ? [0.6, 0.15, 2] : [0.75, 0.26, 3];
      const bend = (reach - 0.24) * 0.7;
      context.save();
      context.rotate((petal / 12) * TAU);
      context.lineWidth = line;
      context.beginPath();
      context.moveTo(half * 0.24, 0);
      context.bezierCurveTo(
        half * (0.24 + bend * 0.4),
        -half * wide,
        half * (0.24 + bend),
        -half * wide,
        half * reach,
        0,
      );
      context.bezierCurveTo(half * (0.24 + bend), half * wide, half * (0.24 + bend * 0.4), half * wide, half * 0.24, 0);
      context.stroke();
      context.restore();
    }
    context.lineWidth = 3.5;
    context.lineCap = context.lineJoin = "round";
    for (let index = 0; index < 48; index++) {
      const rune = RUNES[Math.floor(random() * RUNES.length)]!;
      context.save();
      context.rotate((index / 48) * TAU);
      // Upright for whoever stands before the dais, their heads to the middle.
      context.translate(half * 0.86, 0);
      context.rotate(-Math.PI / 2);
      context.beginPath();
      for (const stroke of rune)
        stroke.forEach(([x, y], point) => {
          const at = [x * half * 0.022, -y * half * 0.043] as const;
          if (point) context.lineTo(...at);
          else context.moveTo(...at);
        });
      context.stroke();
      context.restore();
    }
  },
};
