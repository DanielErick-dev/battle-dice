import { type CanvasLook } from "@/features/shared/three/canvasTexture";
import type { RandomSource } from "@/game/domain/core/random";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The floor: black marble veined with old blood. */
export const BLACK_MARBLE: CanvasLook = {
  size: 1024,
  seed: 33,
  draw: (context, size, random) => {
    context.fillStyle = "#120b10";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 60; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.05 + random() * 0.15),
        random() < 0.5 ? "rgba(74,18,34,0.16)" : "rgba(0,0,0,0.3)",
      );
    for (let vein = 0; vein < 26; vein++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = vein % 2 ? "rgba(150,30,44,0.28)" : "rgba(190,170,180,0.1)";
      context.lineWidth = 0.6 + random() * 1.8;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 26; step++) {
        heading += (random() - 0.5) * 0.9;
        x += Math.cos(heading) * size * 0.02;
        y += Math.sin(heading) * size * 0.02;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The rows of the floor's script, as shares of its radius: where each runs and how tall its runes are. */
export const ROWS = [
  { out: 0.9, tall: 0.085 },
  { out: 0.77, tall: 0.07 },
  { out: 0.66, tall: 0.055 },
] as const;

/** The mask of the channels cut in the floor: rows of runes round the rim, and a seven-pointed star inside them. */
export const BLOOD_CHANNELS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 17,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = "#fff";
    context.lineCap = context.lineJoin = "round";
    const ring = (radius: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    };
    for (const radius of [0.98, 0.838, 0.715, 0.61]) ring(radius, 4);
    ring(0.2, 3);
    for (const { out, tall } of ROWS) {
      const count = Math.floor((TAU * out) / (tall * 0.95));
      for (let rune = 0; rune < count; rune++) {
        context.save();
        context.rotate((rune / count) * TAU);
        context.translate(0, -half * out);
        context.lineWidth = half * tall * 0.11;
        drawRune(context, half * tall, random);
        context.restore();
      }
    }
    context.lineWidth = 5;
    context.beginPath();
    for (let point = 0; point <= 7; point++) {
      const angle = ((point * 3) / 7) * TAU - Math.PI / 2;
      context.lineTo(Math.cos(angle) * half * 0.61, Math.sin(angle) * half * 0.61);
    }
    context.stroke();
  },
};

/** A letter of no alphabet: a stem, and two or three strokes off it. */
function drawRune(context: CanvasRenderingContext2D, tall: number, random: RandomSource) {
  const [top, foot] = [-tall * 0.42, tall * 0.42];
  const stem = (random() - 0.5) * tall * 0.3;
  context.beginPath();
  context.moveTo(stem, top);
  context.lineTo(stem, foot);
  for (let stroke = 0; stroke < 2 + Math.floor(random() * 2); stroke++) {
    const side = random() < 0.5 ? -1 : 1;
    const from = top + random() * (foot - top) * 0.8;
    context.moveTo(stem, from);
    context.lineTo(stem + side * tall * (0.2 + random() * 0.14), from + (random() - 0.4) * tall * 0.45);
  }
  context.stroke();
}
