import { type CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The frozen lake: dark clear ice, cloudy in places, cracked right through. */
export const LAKE_ICE: CanvasLook = {
  size: 1024,
  seed: 8,
  draw: (context, size, random) => {
    context.fillStyle = "#0b2438";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 60; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.05 + random() * 0.16),
        random() < 0.6 ? "rgba(90,170,205,0.13)" : "rgba(0,8,20,0.25)",
      );
    for (let crack = 0; crack < 22; crack++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = `rgba(190,232,245,${0.12 + random() * 0.22})`;
      context.lineWidth = 0.6 + random() * 1.8;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 16; step++) {
        heading += (random() - 0.5) * 0.9;
        const long = size * (0.01 + random() * 0.04);
        x += Math.cos(heading) * long;
        y += Math.sin(heading) * long;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The mask of the frost that grows over the lake from her feet: ferns running outwards, forking as they go. */
export const FROST_FERNS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 4,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.lineCap = "round";
    const fern = (x: number, y: number, heading: number, long: number, depth: number) => {
      const steps = depth === 0 ? 22 : 9;
      const stride = long / steps;
      for (let step = 0; step < steps; step++) {
        const left = 1 - step / steps;
        const [toX, toY] = [x + Math.cos(heading) * stride, y + Math.sin(heading) * stride];
        context.strokeStyle = `rgba(255,255,255,${depth === 0 ? 0.95 : 0.75 - depth * 0.15})`;
        context.lineWidth = Math.max(0.8, (depth === 0 ? 5 : 2.6 / depth) * left);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(toX, toY);
        context.stroke();
        [x, y] = [toX, toY];
        heading += (random() - 0.5) * 0.09;
        if (depth < 2 && step > 1)
          for (const side of [-1, 1])
            fern(
              x,
              y,
              heading + side * (Math.PI / 3),
              long * (depth === 0 ? 0.24 : 0.3) * (0.35 + 0.65 * left),
              depth + 1,
            );
      }
    };
    for (let index = 0; index < 12; index++) {
      const angle = (index / 12) * TAU;
      const from = half * (index % 2 ? 0.34 : 0.1);
      fern(Math.cos(angle) * from, Math.sin(angle) * from, angle, half * 0.96 - from, 0);
    }
    context.strokeStyle = "#fff";
    context.lineWidth = 5;
    context.beginPath();
    context.arc(0, 0, half * 0.98, 0, TAU);
    context.stroke();
  },
};
