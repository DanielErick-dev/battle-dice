import { type CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";
import { FLOE, IMPACT } from "./layout";

const TAU = Math.PI * 2;

/** The top of the floe: old blue ice, wind-packed snow drifted over most of it. */
export const PACKED_SNOW: CanvasLook = {
  size: 1024,
  seed: 21,
  draw: (context, size, random) => {
    context.fillStyle = "#1f4d74";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 50; index++)
      blot(context, random() * size, random() * size, size * (0.05 + random() * 0.12), "rgba(8,30,62,0.35)");
    // Old healed cracks deep in it.
    for (let vein = 0; vein < 40; vein++) {
      const [x, y, turn, long] = [random() * size, random() * size, random() * TAU, size * (0.05 + random() * 0.18)];
      context.strokeStyle = `rgba(150,205,235,${0.1 + random() * 0.2})`;
      context.lineWidth = 0.6 + random() * 1.4;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
      context.stroke();
    }
    // Snow combed into it by the wind: drifts cut sharp on one side, thinning away on the other.
    for (let drift = 0; drift < 64; drift++) {
      const rim = drift % 2 === 0;
      const angle = random() * TAU;
      const out = size * (rim ? 0.4 + random() * 0.08 : random() * 0.44);
      const [x, y] = [size / 2 + Math.cos(angle) * out, size / 2 + Math.sin(angle) * out];
      const [long, high] = [size * (0.05 + random() * 0.1), size * (0.014 + random() * 0.03)];
      context.save();
      context.translate(x, y);
      // Those at the rim lie along it, the rest across the wind.
      context.rotate(rim ? angle + Math.PI / 2 : -0.5 + (random() - 0.5) * 0.7);
      const fade = context.createLinearGradient(0, -high, 0, high * 1.4);
      fade.addColorStop(0, `rgba(228,241,250,${(rim ? 0.4 : 0.12) + random() * (rim ? 0.4 : 0.22)})`);
      fade.addColorStop(1, "rgba(180,212,235,0)");
      context.fillStyle = fade;
      context.beginPath();
      context.moveTo(-long, high * 0.3);
      context.bezierCurveTo(-long * 0.4, -high * 1.3, long * 0.3, -high * 1.1, long, 0);
      context.bezierCurveTo(long * 0.4, high * 1.6, -long * 0.4, high * 1.6, -long, high * 0.3);
      context.fill();
      context.restore();
    }
    for (let grain = 0; grain < 5000; grain++) {
      context.fillStyle = `rgba(235,246,255,${random() * 0.4})`;
      context.fillRect(random() * size, random() * size, 1 + random() * 1.6, 1 + random());
    }
  },
};

/** The mask of the cracks his blow sends through the floe: jagged, forking, thinner the further they run. */
export const BLOW_CRACKS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 6,
  draw: (context, size, random) => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.lineCap = "round";
    const unit = size / (FLOE.reach * 2);
    const [fromX, fromY] = [size / 2 + IMPACT.x * unit, size / 2 + IMPACT.z * unit];
    const crack = (x: number, y: number, heading: number, steps: number, width: number) => {
      const straight = heading;
      for (let step = 0; step < steps; step++) {
        const left = 1 - step / steps;
        heading = straight + (random() - 0.5) * 1.1;
        const long = unit * (0.06 + random() * 0.09);
        const [toX, toY] = [x + Math.cos(heading) * long, y + Math.sin(heading) * long];
        for (const [grown, alpha] of [
          [3.4, 0.2],
          [1, 1],
        ] as const) {
          context.strokeStyle = `rgba(255,255,255,${alpha})`;
          context.lineWidth = Math.max(1, width * left * grown);
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(toX, toY);
          context.stroke();
        }
        [x, y] = [toX, toY];
        if (width > 2.5 && step > 1 && random() < 0.36)
          crack(
            x,
            y,
            straight + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5),
            Math.ceil(steps * left * 0.55),
            width * 0.5,
          );
      }
    };
    for (let index = 0; index < 11; index++) crack(fromX, fromY, ((index + random() * 0.6) / 11) * TAU, 24, 7);
    blot(context, fromX, fromY, unit * 0.2, "rgba(255,255,255,0.9)");
  },
};
