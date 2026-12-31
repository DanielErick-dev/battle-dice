import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

function marble(ground: string, clouds: readonly [string, string], veins: readonly [string, string]): CanvasLook {
  return {
    size: 1024,
    seed: 37,
    draw: (context, size, random) => {
      context.fillStyle = ground;
      context.fillRect(0, 0, size, size);
      for (let index = 0; index < 90; index++)
        blot(
          context,
          random() * size,
          random() * size,
          size * (0.04 + random() * 0.14),
          clouds[random() < 0.5 ? 0 : 1],
        );
      for (let index = 0; index < 70; index++) {
        let [x, y, heading] = [random() * size, random() * size, random() * TAU];
        context.strokeStyle = veins[random() < 0.7 ? 0 : 1];
        context.lineWidth = 0.6 + random() * 2.4;
        context.beginPath();
        context.moveTo(x, y);
        for (let step = 0; step < 14; step++) {
          heading += (random() - 0.5) * 1.1;
          x += Math.cos(heading) * size * 0.022;
          y += Math.sin(heading) * size * 0.022;
          context.lineTo(x, y);
        }
        context.stroke();
      }
    },
  };
}

/** Heaven's floor, and the same stone after the Fall. */
export const PEARL = marble(
  "#77757a",
  ["rgba(226,222,216,0.2)", "rgba(50,52,70,0.2)"],
  ["rgba(84,82,92,0.3)", "rgba(190,146,62,0.4)"],
);
export const CHARRED = marble(
  "#171213",
  ["rgba(70,52,50,0.16)", "rgba(0,0,0,0.3)"],
  ["rgba(0,0,0,0.6)", "rgba(120,60,44,0.3)"],
);

/** The mask of what's set in it: six wings folded round a great eye, in a ring of flames. */
export const SERAPH_SIGN: CanvasLook = {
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
      [0.97, 8],
      [0.83, 4],
      [0.2, 5],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    }
    for (let tongue = 0; tongue < 36; tongue++) {
      context.save();
      context.rotate((tongue / 36) * TAU);
      const tall = half * (tongue % 2 ? 0.07 : 0.11);
      context.beginPath();
      context.moveTo(-half * 0.03, -half * 0.845);
      context.quadraticCurveTo(-half * 0.035, -half * 0.88, half * 0.012, -half * 0.845 - tall);
      context.quadraticCurveTo(half * 0.045, -half * 0.88, half * 0.03, -half * 0.845);
      context.fill();
      context.restore();
    }
    for (let wing = 0; wing < 6; wing++) {
      context.save();
      context.rotate((wing / 6) * TAU);
      // Feathers fanned from the wing's root, longest in the middle.
      for (let feather = -4; feather <= 4; feather++) {
        const lean = feather * 0.105;
        const long = half * (0.56 - 0.022 * feather * feather);
        context.save();
        context.rotate(lean);
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(0, -half * 0.22);
        context.quadraticCurveTo(-half * 0.045, -half * 0.22 - long * 0.6, 0, -half * 0.22 - long);
        context.quadraticCurveTo(half * 0.045, -half * 0.22 - long * 0.6, 0, -half * 0.22);
        context.stroke();
        context.restore();
      }
      context.restore();
    }
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(-half * 0.17, 0);
    context.quadraticCurveTo(0, -half * 0.16, half * 0.17, 0);
    context.quadraticCurveTo(0, half * 0.16, -half * 0.17, 0);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, half * 0.055, 0, TAU);
    context.fill();
  },
};
