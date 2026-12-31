import type { CanvasLook, Painter } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

const veined =
  (stone: string, clouds: string, veins: readonly string[], count: number): Painter =>
  (context, size, random) => {
    context.fillStyle = stone;
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 40; index++)
      blot(context, random() * size, random() * size, size * (0.08 + random() * 0.18), clouds);
    for (let index = 0; index < count; index++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = veins[index % veins.length]!;
      context.lineWidth = 0.5 + random() * 1.8;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 30; step++) {
        heading += (random() - 0.5) * 0.8;
        x += Math.cos(heading) * size * 0.02;
        y += Math.sin(heading) * size * 0.02;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  };

/** The floor: night-blue marble with pale and gold veins. */
export const NIGHT_MARBLE: CanvasLook = {
  size: 1024,
  seed: 23,
  draw: veined(
    "#0e1730",
    "rgba(52,84,150,0.12)",
    ["rgba(190,208,240,0.16)", "rgba(190,208,240,0.09)", "rgba(214,164,82,0.4)"],
    26,
  ),
};

/** The columns: white marble, faintly grey. */
export const WHITE_MARBLE: CanvasLook = {
  size: 512,
  seed: 41,
  tile: true,
  draw: veined("#efe9dd", "rgba(168,166,172,0.13)", ["rgba(110,112,124,0.2)", "rgba(196,150,82,0.2)"], 16),
};

/** The mask of the gold set in the floor: a sun of rays round a pair of scales, inside a Greek key. */
export const SUN_INLAY: CanvasLook = {
  size: 1024,
  linear: true,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = context.fillStyle = "#fff";
    context.lineCap = context.lineJoin = "round";
    const ring = (radius: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    };
    ring(0.975, 5);
    ring(0.8, 4);
    ring(0.4, 4);
    ring(0.37, 2);
    greekKey(context, half * 0.838, half * 0.935, 40);
    for (let ray = 0; ray < 32; ray++) {
      const long = ray % 2 === 0;
      context.save();
      context.rotate((ray / 32) * TAU);
      context.beginPath();
      context.moveTo(half * 0.43, -half * (long ? 0.024 : 0.012));
      context.lineTo(half * (long ? 0.76 : 0.6), 0);
      context.lineTo(half * 0.43, half * (long ? 0.024 : 0.012));
      context.fill();
      context.restore();
    }
    scales(context, half * 0.3);
  },
};

/** A key pattern running round between two radii. */
function greekKey(context: CanvasRenderingContext2D, inner: number, outer: number, count: number) {
  // One turn of the key in a unit square: [along, out].
  const key = [
    [0, 0],
    [0, 1],
    [0.8, 1],
    [0.8, 0.3],
    [0.35, 0.3],
    [0.35, 0.65],
    [0.55, 0.65],
  ] as const;
  context.lineWidth = 5;
  for (let index = 0; index < count; index++) {
    context.beginPath();
    for (const [along, out] of [[-0.2, 0] as const, ...key]) {
      const angle = ((index + along) / count) * TAU;
      const radius = inner + (outer - inner) * out;
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.stroke();
  }
}

/** The scales of justice, upright for whoever stands before the dais. */
function scales(context: CanvasRenderingContext2D, reach: number) {
  context.lineWidth = 6;
  const line = (...points: readonly (readonly [number, number])[]) => {
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x * reach, y * reach);
    context.stroke();
  };
  line([0, -0.75], [0, 0.75]);
  line([-0.35, 0.78], [0.35, 0.78]);
  line([-0.8, -0.5], [0, -0.58], [0.8, -0.5]);
  for (const side of [-0.8, 0.8]) {
    line([side - 0.27, 0.12], [side, -0.5], [side + 0.27, 0.12]);
    context.beginPath();
    context.arc(side * reach, 0.12 * reach, 0.27 * reach, 0, Math.PI);
    context.fill();
  }
}
