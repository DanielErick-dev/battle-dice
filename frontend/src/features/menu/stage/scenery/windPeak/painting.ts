import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The dais: jade slate, veined and clouded. */
export const JADE: CanvasLook = {
  size: 1024,
  seed: 29,
  draw: (context, size, random) => {
    context.fillStyle = "#2c3b36";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 110; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.03 + random() * 0.13),
        random() < 0.5 ? "rgba(128,168,146,0.13)" : "rgba(6,14,12,0.2)",
      );
    for (let index = 0; index < 60; index++) {
      let [x, y, heading] = [random() * size, random() * size, random() * TAU];
      context.strokeStyle = random() < 0.5 ? "rgba(6,12,10,0.4)" : "rgba(190,222,204,0.16)";
      context.lineWidth = 0.6 + random() * 1.8;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 10; step++) {
        heading += (random() - 0.5) * 1.4;
        x += Math.cos(heading) * size * 0.02;
        y += Math.sin(heading) * size * 0.02;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The mask of what's inlaid: a ring of runes, and in each quarter the sign of the element whose corner it faces. */
export const FOUR_SIGNS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 5,
  draw: (context, size, random) => {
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
    ring(0.96, 7);
    ring(0.8, 4);
    ring(0.3, 6);
    ring(0.25, 2);
    for (let rune = 0; rune < 36; rune++) {
      context.save();
      context.rotate((rune / 36) * TAU);
      context.translate(0, -half * 0.88);
      context.lineWidth = 5;
      const tall = half * 0.045;
      context.beginPath();
      context.moveTo(0, -tall);
      context.lineTo(0, tall);
      for (let arm = 0; arm < 2; arm++) {
        const from = (random() * 2 - 1) * tall;
        context.moveTo(0, from);
        context.lineTo((random() < 0.5 ? -1 : 1) * tall * 0.75, from + (random() - 0.5) * tall * 1.6);
      }
      context.stroke();
      context.restore();
    }
    for (let quarter = 0; quarter < 4; quarter++) {
      context.save();
      context.rotate((quarter / 4) * TAU);
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(0, -half * 0.33);
      context.lineTo(0, -half * 0.77);
      context.stroke();
      context.restore();
    }
    // The canvas's right is his left and its foot the front: water front right, fire behind it, and so round.
    const signs = [wave, stone, whirl, flame];
    [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].forEach(([x, y], index) => {
      context.save();
      context.translate(x! * half * 0.39, y! * half * 0.39);
      context.lineWidth = 9;
      signs[index]!(context, half * 0.14);
      context.restore();
    });
  },
};

function wave(context: CanvasRenderingContext2D, reach: number) {
  for (const y of [-0.55, 0, 0.55]) {
    context.beginPath();
    for (let step = 0; step <= 24; step++) {
      const x = (step / 24) * 2 - 1;
      context.lineTo(x * reach, (y + 0.2 * Math.sin(x * Math.PI * 2)) * reach);
    }
    context.stroke();
  }
}

function stone(context: CanvasRenderingContext2D, reach: number) {
  context.beginPath();
  for (let side = 0; side <= 6; side++)
    context.lineTo(Math.cos((side / 6) * TAU) * reach, Math.sin((side / 6) * TAU) * reach);
  context.stroke();
  context.beginPath();
  for (const [x, y] of [
    [-0.5, 0.42],
    [0, -0.48],
    [0.5, 0.42],
    [-0.5, 0.42],
  ] as const)
    context.lineTo(x * reach, y * reach);
  context.stroke();
}

function whirl(context: CanvasRenderingContext2D, reach: number) {
  for (let arm = 0; arm < 3; arm++) {
    context.beginPath();
    for (let step = 0; step <= 20; step++) {
      const angle = (arm / 3) * TAU + (step / 20) * 3.4;
      context.lineTo(Math.cos(angle) * reach * (step / 20), Math.sin(angle) * reach * (step / 20));
    }
    context.stroke();
  }
}

function flame(context: CanvasRenderingContext2D, reach: number) {
  for (const size of [1, 0.45]) {
    context.beginPath();
    context.moveTo(0, reach);
    context.bezierCurveTo(-reach * size, reach * 0.7, -reach * size * 0.9, -reach * 0.1 * size, 0, -reach * size);
    context.bezierCurveTo(reach * 0.15, -reach * 0.3 * size, reach * size * 1.1, reach * 0.2, 0, reach);
    context.stroke();
  }
}
