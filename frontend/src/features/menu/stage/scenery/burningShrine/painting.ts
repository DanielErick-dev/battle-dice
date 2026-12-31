import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The bed of the shallow water she stands in: black stone, almost nothing of it seen. */
export const BLACK_BED: CanvasLook = {
  size: 512,
  seed: 23,
  draw: (context, size, random) => {
    context.fillStyle = "#110d13";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 90; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.03 + random() * 0.14),
        random() < 0.4 ? "rgba(92,58,66,0.16)" : "rgba(0,0,0,0.3)",
      );
  },
};

/** The mask of the seal that spreads under her: lines of brushed script running out from the middle, between rings. */
export const SEAL_SCRIPT: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 47,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = "#fff";
    context.lineCap = "round";
    for (const [radius, width] of [
      [0.21, 7],
      [0.245, 3],
      [0.95, 8],
      [0.915, 3],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    }
    /** A sign that reads as brushed script: a few strokes, some hooked, in a box `box` across. */
    const sign = (box: number) => {
      const strokes = 3 + Math.floor(random() * 4);
      for (let stroke = 0; stroke < strokes; stroke++) {
        const across = random() < 0.55;
        const at = (random() - 0.5) * box * 0.8;
        const [from, to] = [-box * (0.25 + random() * 0.22), box * (0.2 + random() * 0.26)];
        context.lineWidth = box * (0.07 + random() * 0.07);
        context.beginPath();
        if (across) {
          context.moveTo(from, at);
          context.quadraticCurveTo(0, at - box * 0.05, to, at + (random() - 0.5) * box * 0.1);
        } else {
          context.moveTo(at, from);
          context.quadraticCurveTo(at + (random() - 0.5) * box * 0.2, 0, at + (random() - 0.5) * box * 0.4, to);
          if (random() < 0.4) context.lineTo(at - box * 0.14, to - box * 0.1);
        }
        context.stroke();
      }
    };
    const lines = 20;
    for (let line = 0; line < lines; line++) {
      const long = line % 2 ? 7 : 10;
      for (let place = 0; place < long; place++) {
        const box = half * (0.05 + 0.0028 * place);
        context.save();
        context.rotate((line / lines) * TAU);
        context.translate(half * (0.3 + place * 0.063), 0);
        context.rotate(Math.PI / 2);
        sign(box);
        context.restore();
      }
    }
  },
};
