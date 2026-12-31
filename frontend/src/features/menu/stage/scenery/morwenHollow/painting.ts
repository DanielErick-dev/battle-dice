import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The dais: black earth trodden hard as stone, with dead leaves pressed into it. */
export const BLACK_EARTH: CanvasLook = {
  size: 1024,
  seed: 31,
  draw: (context, size, random) => {
    context.fillStyle = "#1b1416";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 150; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.02 + random() * 0.1),
        random() < 0.5 ? "rgba(96,70,66,0.16)" : "rgba(3,1,2,0.3)",
      );
    for (let grit = 0; grit < 9000; grit++) {
      context.fillStyle = random() < 0.6 ? "rgba(0,0,0,0.35)" : "rgba(130,104,96,0.2)";
      context.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
    }
    for (let leaf = 0; leaf < 260; leaf++) {
      const shade = 40 + random() * 62;
      context.save();
      context.translate(random() * size, random() * size);
      context.rotate(random() * TAU);
      context.fillStyle = `rgba(${Math.round(shade)},${Math.round(shade * 0.24)},${Math.round(shade * 0.18)},0.8)`;
      const long = 7 + random() * 12;
      context.beginPath();
      context.moveTo(-long, 0);
      context.quadraticCurveTo(0, -long * 0.6, long, 0);
      context.quadraticCurveTo(0, long * 0.6, -long, 0);
      context.fill();
      context.strokeStyle = "rgba(10,3,3,0.7)";
      context.beginPath();
      context.moveTo(-long, 0);
      context.lineTo(long, 0);
      context.stroke();
      context.restore();
    }
  },
};

/** The mask of what runs through it: blood in cracks that fork from under her feet out to the rim. */
export const VEINS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 13,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = "#fff";
    context.lineCap = "round";
    const crack = (x: number, y: number, heading: number, width: number, steps: number) => {
      for (let step = 0; step < steps; step++) {
        heading += (random() - 0.5) * 0.95;
        // Pulled back outwards, so none of them curls in on itself.
        const out = Math.atan2(y, x);
        heading += Math.sin(out - heading) * 0.22;
        const [toX, toY] = [x + Math.cos(heading) * half * 0.045, y + Math.sin(heading) * half * 0.045];
        if (Math.hypot(toX, toY) > half * 0.97) return;
        context.lineWidth = Math.max(1.2, width * (1 - (step / steps) * 0.75) * (0.7 + random() * 0.6));
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(toX, toY);
        context.stroke();
        [x, y] = [toX, toY];
        if (width > 2 && random() < 0.26)
          crack(x, y, heading + (random() < 0.5 ? -0.8 : 0.8), width * 0.55, steps - step);
      }
    };
    for (let arm = 0; arm < 9; arm++) {
      const turn = (arm / 9) * TAU + random() * 0.3;
      crack(Math.cos(turn) * half * 0.12, Math.sin(turn) * half * 0.12, turn, 9, 22);
    }
    context.lineWidth = 7;
    context.beginPath();
    context.arc(0, 0, half * 0.965, 0, TAU);
    context.stroke();
  },
};
