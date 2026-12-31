import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;
export const NUMERALS = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

/** The floor: blued steel, brushed round and scuffed. */
export const BLUED_STEEL: CanvasLook = {
  size: 1024,
  seed: 5,
  draw: (context, size, random) => {
    context.fillStyle = "#141a26";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 50; index++)
      blot(context, random() * size, random() * size, size * (0.06 + random() * 0.16), "rgba(60,84,128,0.11)");
    context.lineWidth = 1;
    for (let index = 0; index < 900; index++) {
      const from = random() * TAU;
      context.strokeStyle = `rgba(${random() < 0.5 ? "170,190,225" : "0,0,0"},${0.03 + random() * 0.07})`;
      context.beginPath();
      context.arc(size / 2, size / 2, random() * size * 0.5, from, from + 0.2 + random() * 0.9);
      context.stroke();
    }
  },
};

/** The mask of the brass set in the floor: a clock's face, twelve towards the back, and wheels engraved inside it. */
export const DIAL_INLAY: CanvasLook = {
  size: 1024,
  linear: true,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = context.fillStyle = "#fff";
    const ring = (radius: number, width: number) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    };
    ring(0.98, 5);
    ring(0.86, 3);
    ring(0.62, 4);
    ring(0.585, 2);
    for (let minute = 0; minute < 60; minute++) {
      context.save();
      context.rotate((minute / 60) * TAU);
      const hour = minute % 5 === 0;
      context.fillRect(-half * (hour ? 0.011 : 0.004), -half * 0.965, half * (hour ? 0.022 : 0.008), half * 0.085);
      context.restore();
    }
    context.font = `600 ${half * 0.17}px Georgia, serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    NUMERALS.forEach((numeral, hour) => {
      context.save();
      context.rotate((hour / 12) * TAU);
      context.fillText(numeral, 0, -half * 0.735);
      context.restore();
    });
    for (const [x, y, radius, teeth] of [
      [0, 0, 0.3, 30],
      [0.3, -0.29, 0.13, 13],
      [-0.31, 0.27, 0.13, 13],
      [-0.28, -0.34, 0.09, 9],
      [0.27, 0.35, 0.09, 9],
    ] as const)
      engravedWheel(context, x * half, y * half, radius * half, teeth);
  },
};

function engravedWheel(context: CanvasRenderingContext2D, x: number, y: number, radius: number, teeth: number) {
  context.save();
  context.translate(x, y);
  context.lineWidth = 3;
  context.beginPath();
  for (let index = 0; index <= teeth * 4; index++) {
    const out = index % 4 < 2 ? radius : radius * (1 - 3.2 / teeth);
    const angle = (index / (teeth * 4)) * TAU;
    context.lineTo(Math.cos(angle) * out, Math.sin(angle) * out);
  }
  context.stroke();
  for (const share of [0.72, 0.24]) {
    context.beginPath();
    context.arc(0, 0, radius * share, 0, TAU);
    context.stroke();
  }
  for (let spoke = 0; spoke < 6; spoke++) {
    const angle = (spoke / 6) * TAU;
    context.beginPath();
    context.moveTo(Math.cos(angle) * radius * 0.24, Math.sin(angle) * radius * 0.24);
    context.lineTo(Math.cos(angle) * radius * 0.72, Math.sin(angle) * radius * 0.72);
    context.stroke();
  }
  context.restore();
}

/** The great clock's hour ring, unrolled flat over a square: numerals cut out of brass, lit from behind. */
export const HOUR_RING: CanvasLook = {
  size: 1024,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#17120c";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.fillStyle = "#ffc46b";
    context.font = `600 ${half * 0.135}px Georgia, serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    NUMERALS.forEach((numeral, hour) => {
      context.save();
      context.rotate((hour / 12) * TAU);
      context.fillText(numeral, 0, -half * 0.915);
      context.restore();
    });
    for (let minute = 0; minute < 60; minute++) {
      if (minute % 5 === 0) continue;
      context.save();
      context.rotate((minute / 60) * TAU);
      context.fillRect(-2, -half * 0.945, 4, half * 0.05);
      context.restore();
    }
  },
};

/** A torn puff of steam: thick in its middle, in shreds at its edge. */
export const STEAM_PUFF: CanvasLook = {
  size: 256,
  seed: 23,
  draw: (context, size, random) => {
    for (let index = 0; index < 90; index++) {
      const [turn, far] = [random() * TAU, random() ** 0.8 * 0.3];
      const reach = size * (0.03 + (0.34 - far) * (0.2 + random() * 0.35));
      const [x, y] = [size / 2 + Math.cos(turn) * far * size, size / 2 + Math.sin(turn) * far * size];
      blot(context, x, y, reach, `rgba(255,255,255,${0.1 + random() * 0.16})`);
    }
  },
};
