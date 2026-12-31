import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The courtyard's paving: rings of basalt slabs, each its own shade, the joints worn and sooty. */
export const PAVING: CanvasLook = {
  size: 1024,
  seed: 29,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#0c0909";
    context.fillRect(0, 0, size, size);
    context.save();
    context.translate(half, half);
    const rings = [0, 0.16, 0.36, 0.57, 0.79, 1.02, 1.3, 1.6];
    rings.slice(1).forEach((outer, ring) => {
      const inner = rings[ring]!;
      const slabs = ring === 0 ? 1 : 4 + ring * 4;
      const start = random() * TAU;
      for (let slab = 0; slab < slabs; slab++) {
        const tone = 24 + random() * 22;
        const gap = ring === 0 ? 0 : 0.008 / outer;
        const [from, to] = [start + (slab / slabs) * TAU + gap, start + ((slab + 1) / slabs) * TAU - gap];
        context.fillStyle = `rgb(${Math.round(tone * 1.12)},${Math.round(tone * 0.94)},${Math.round(tone * 0.95)})`;
        context.beginPath();
        context.arc(0, 0, half * (outer - 0.008), from, to);
        context.arc(0, 0, half * (inner + 0.008), to, from, true);
        context.fill();
      }
    });
    context.restore();
    for (let index = 0; index < 120; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.015 + random() * 0.09),
        random() < 0.65 ? "rgba(0,0,0,0.25)" : "rgba(170,120,104,0.08)",
      );
    for (let crack = 0; crack < 46; crack++) {
      let [x, y, heading] = [random() * size, random() * size, random() * TAU];
      context.strokeStyle = random() < 0.7 ? "rgba(0,0,0,0.7)" : "rgba(190,150,136,0.16)";
      context.lineWidth = 0.7 + random() * 1.5;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 8; step++) {
        heading += (random() - 0.5) * 1.7;
        x += Math.cos(heading) * size * 0.014;
        y += Math.sin(heading) * size * 0.014;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The mask of what burns in the stone: the sign of fire in the middle, tongues of flame curling out to a ring. */
export const FIRE_SIGN: CanvasLook = {
  size: 1024,
  linear: true,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = context.fillStyle = "#fff";
    context.lineCap = context.lineJoin = "round";
    for (const [radius, width] of [
      [0.96, 8],
      [0.91, 3],
      [0.4, 6],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    }
    for (let tongue = 0; tongue < 12; tongue++) {
      context.save();
      context.rotate((tongue / 12) * TAU);
      context.scale(half, half);
      const long = tongue % 2 ? 0.3 : 0.45;
      context.beginPath();
      context.moveTo(-0.085, -0.425);
      context.bezierCurveTo(-0.13, -0.5, -0.02, -0.42 - long * 0.6, 0.075, -0.42 - long);
      context.bezierCurveTo(0.055, -0.42 - long * 0.62, 0.15, -0.55, 0.075, -0.425);
      context.closePath();
      context.fill();
      context.fillStyle = "#000";
      context.beginPath();
      context.moveTo(-0.03, -0.44);
      context.bezierCurveTo(-0.06, -0.5, 0.0, -0.42 - long * 0.42, 0.045, -0.42 - long * 0.66);
      context.bezierCurveTo(0.03, -0.42 - long * 0.35, 0.07, -0.5, 0.035, -0.44);
      context.closePath();
      context.fill();
      context.restore();
    }
    // "Fire" in four strokes of a brush.
    const stroke = (points: readonly (readonly [number, number, number])[]) => {
      for (let part = 1; part < points.length; part++) {
        const [fromX, fromY, fromWide] = points[part - 1]!;
        const [toX, toY, toWide] = points[part]!;
        for (let step = 0; step <= 24; step++) {
          const along = step / 24;
          context.beginPath();
          context.arc(
            half * (fromX + (toX - fromX) * along),
            half * (fromY + (toY - fromY) * along),
            half * (fromWide + (toWide - fromWide) * along),
            0,
            TAU,
          );
          context.fill();
        }
      }
    };
    stroke([
      [0.01, -0.27, 0.026],
      [0.0, -0.05, 0.022],
      [-0.07, 0.1, 0.018],
      [-0.24, 0.24, 0.005],
    ]);
    stroke([
      [0.0, -0.04, 0.012],
      [0.09, 0.1, 0.02],
      [0.25, 0.22, 0.03],
    ]);
    stroke([
      [-0.2, -0.12, 0.024],
      [-0.15, -0.0, 0.008],
    ]);
    stroke([
      [0.2, -0.15, 0.024],
      [0.11, -0.01, 0.006],
    ]);
  },
};
