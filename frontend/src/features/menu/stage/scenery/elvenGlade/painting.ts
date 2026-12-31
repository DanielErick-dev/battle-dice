import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The dais: old grey-green stone with moss deep in it, thicker towards the rim. */
export const MOSSED: CanvasLook = {
  size: 1024,
  seed: 41,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#3a4034";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 130; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.02 + random() * 0.1),
        random() < 0.5 ? "rgba(150,160,130,0.13)" : "rgba(8,12,6,0.24)",
      );
    for (let crack = 0; crack < 60; crack++) {
      let [x, y, heading] = [random() * size, random() * size, random() * TAU];
      context.strokeStyle = random() < 0.65 ? "rgba(6,10,4,0.6)" : "rgba(190,204,160,0.14)";
      context.lineWidth = 0.7 + random() * 1.7;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 10; step++) {
        heading += (random() - 0.5) * 1.6;
        x += Math.cos(heading) * size * 0.016;
        y += Math.sin(heading) * size * 0.016;
        context.lineTo(x, y);
      }
      context.stroke();
    }
    // Cushions of moss: many small strokes, so each has a nap of its own.
    for (let cushion = 0; cushion < 230; cushion++) {
      const out = 1 - random() ** 1.9 * 0.75;
      const turn = random() * TAU;
      const [x, y] = [half + Math.cos(turn) * out * half, half + Math.sin(turn) * out * half];
      const radius = size * (0.012 + random() * 0.05 * out);
      blot(context, x, y, radius * 1.3, "rgba(30,50,12,0.8)");
      for (let nap = 0; nap < radius * 5; nap++) {
        const [away, way] = [Math.sqrt(random()) * radius, random() * TAU];
        const green = 70 + random() * 75 - (away / radius) * 26;
        context.strokeStyle = `rgba(${Math.round(green * 0.62)},${Math.round(green)},${Math.round(green * 0.24)},0.7)`;
        context.lineWidth = 1 + random() * 1.2;
        const [fromX, fromY] = [x + Math.cos(way) * away, y + Math.sin(way) * away];
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(fromX + (random() - 0.5) * 7, fromY - 2 - random() * 5);
        context.stroke();
      }
    }
  },
};

/** The mask of what's carved in it: a tree seen from above, its boughs parting towards a ring of leaves. */
export const TREE_SIGN: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 3,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = context.fillStyle = "#fff";
    context.lineCap = "round";
    const ring = (radius: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    };
    ring(0.95, 6);
    ring(0.79, 3);
    ring(0.2, 5);
    const leaf = (x: number, y: number, turn: number, long: number) => {
      context.save();
      context.translate(x, y);
      context.rotate(turn);
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(long * 0.45, -long * 0.42, long, 0);
      context.quadraticCurveTo(long * 0.45, long * 0.42, 0, 0);
      context.fill();
      context.restore();
    };
    const bough = (x: number, y: number, turn: number, long: number, width: number, depth: number) => {
      const bend = depth % 2 ? 0.35 : -0.35;
      const [toX, toY] = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(
        x + Math.cos(turn + bend) * long * 0.55,
        y + Math.sin(turn + bend) * long * 0.55,
        toX,
        toY,
      );
      context.stroke();
      if (depth === 0) return leaf(toX, toY, turn, half * 0.075);
      bough(toX, toY, turn - 0.42, long * 0.74, width * 0.66, depth - 1);
      bough(toX, toY, turn + 0.42, long * 0.74, width * 0.66, depth - 1);
    };
    for (let arm = 0; arm < 8; arm++) {
      const turn = (arm / 8) * TAU;
      bough(Math.cos(turn) * half * 0.2, Math.sin(turn) * half * 0.2, turn, half * 0.21, 8, 2);
    }
    for (let mark = 0; mark < 40; mark++) {
      const turn = (mark / 40) * TAU;
      leaf(Math.cos(turn) * half * 0.87, Math.sin(turn) * half * 0.87, turn + (mark % 2 ? 0.8 : -0.8), half * 0.055);
    }
  },
};
