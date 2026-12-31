import { type CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

function drawBubble(context: CanvasRenderingContext2D, size: number) {
  const centre = size / 2;
  context.strokeStyle = "rgba(255,255,255,0.9)";
  context.lineWidth = size * 0.08;
  context.beginPath();
  context.arc(centre, centre, centre * 0.8, 0, TAU);
  context.stroke();
  context.fillStyle = "rgba(255,255,255,0.9)";
  context.beginPath();
  context.arc(centre - centre * 0.3, centre - centre * 0.3, centre * 0.16, 0, TAU);
  context.fill();
}

export const BUBBLE: CanvasLook = { size: 32, draw: drawBubble };

/** The floor: deep sea-blue marble, wet. */
export const SEA_MARBLE: CanvasLook = {
  size: 1024,
  seed: 13,
  draw: (context, size, random) => {
    context.fillStyle = "#081a26";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 70; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.05 + random() * 0.15),
        random() < 0.6 ? "rgba(24,78,108,0.18)" : "rgba(0,8,14,0.22)",
      );
    for (let vein = 0; vein < 24; vein++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = vein % 3 ? "rgba(150,220,210,0.13)" : "rgba(220,170,80,0.3)";
      context.lineWidth = 0.6 + random() * 1.6;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 28; step++) {
        heading += (random() - 0.5) * 0.8;
        x += Math.cos(heading) * size * 0.02;
        y += Math.sin(heading) * size * 0.02;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The mask of the gold in the floor: breaking waves round the rim, scales inside them, a compass of tridents. */
export const TIDE_INLAY: CanvasLook = {
  size: 1024,
  linear: true,
  draw: (context, size) => {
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
    ring(0.98, 5);
    ring(0.8, 4);
    ring(0.5, 4);
    ring(0.47, 2);
    context.lineWidth = 7;
    for (let breaker = 0; breaker < 24; breaker++) {
      context.save();
      context.rotate((breaker / 24) * TAU);
      context.translate(0, -half * 0.885);
      // Up the wave's back to its crest, then round and round into the curl.
      const unit = half * 0.115;
      context.beginPath();
      context.moveTo(-unit, unit * 0.6);
      context.quadraticCurveTo(-unit * 0.5, -unit * 0.55, unit * 0.1, -unit * 0.55);
      for (let turn = 0; turn <= 1; turn += 0.02) {
        const [angle, radius] = [(turn * 3.3 - 0.5) * Math.PI, unit * (0.55 - 0.45 * turn)];
        context.lineTo(unit * 0.1 + Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.stroke();
      context.restore();
    }
    context.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
      const radius = half * (0.56 + row * 0.062);
      for (let scale = 0; scale < 40; scale++) {
        const angle = ((scale + (row % 2) / 2) / 40) * TAU;
        context.beginPath();
        context.arc(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          half * 0.044,
          angle - Math.PI / 2,
          angle + Math.PI / 2,
        );
        context.stroke();
      }
    }
    for (let point = 0; point < 8; point++) {
      context.save();
      context.rotate((point / 8) * TAU);
      const long = point % 2 === 0;
      const reach = half * (long ? 0.44 : 0.3);
      context.lineWidth = long ? 9 : 5;
      context.beginPath();
      context.moveTo(0, -half * 0.07);
      context.lineTo(0, -reach);
      context.stroke();
      if (long) {
        context.beginPath();
        context.arc(0, -reach * 0.76, half * 0.055, 0, Math.PI);
        context.stroke();
        for (const side of [-1, 1]) {
          context.beginPath();
          context.moveTo(side * half * 0.055, -reach * 0.76);
          context.lineTo(side * half * 0.055, -reach * 0.94);
          context.stroke();
        }
      }
      context.restore();
    }
  },
};
