import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The floor: wet slate, dark blue and chipped. */
export const SLATE: CanvasLook = {
  size: 1024,
  seed: 17,
  draw: (context, size, random) => {
    context.fillStyle = "#1a2130";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 90; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.03 + random() * 0.14),
        random() < 0.5 ? "rgba(84,104,140,0.13)" : "rgba(4,6,12,0.2)",
      );
    for (let index = 0; index < 70; index++) {
      let [x, y] = [random() * size, random() * size];
      let heading = random() * TAU;
      context.strokeStyle = random() < 0.6 ? "rgba(3,5,10,0.4)" : "rgba(150,172,210,0.13)";
      context.lineWidth = 0.6 + random() * 1.6;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 9; step++) {
        heading += (random() - 0.5) * 1.5;
        x += Math.cos(heading) * size * 0.018;
        y += Math.sin(heading) * size * 0.018;
        context.lineTo(x, y);
      }
      context.stroke();
    }
  },
};

/** The mask of the gold in the floor: a whirl of eight arms, the eight trigrams, and clouds curling round the edge. */
export const STORM_INLAY: CanvasLook = {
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
    ring(0.975, 6);
    ring(0.78, 4);
    ring(0.5, 5);
    ring(0.47, 2);
    for (let cloud = 0; cloud < 16; cloud++) {
      context.save();
      context.rotate((cloud / 16) * TAU);
      context.translate(0, -half * 0.86);
      curl(context, half * 0.075, cloud % 2 ? 1 : -1);
      context.restore();
    }
    // Each bit of `lines` is one of a trigram's three lines: whole, or broken in the middle.
    [7, 3, 5, 1, 0, 4, 2, 6].forEach((lines, index) => {
      context.save();
      context.rotate((index / 8) * TAU);
      for (let line = 0; line < 3; line++) {
        const y = -half * (0.585 + line * 0.052);
        const [wide, thick] = [half * 0.19, half * 0.027];
        if ((lines >> line) & 1) context.fillRect(-wide / 2, y, wide, thick);
        else {
          context.fillRect(-wide / 2, y, wide * 0.42, thick);
          context.fillRect(wide * 0.08, y, wide * 0.42, thick);
        }
      }
      context.restore();
    });
    for (let arm = 0; arm < 8; arm++) {
      context.save();
      context.rotate((arm / 8) * TAU);
      context.beginPath();
      for (let step = 0; step <= 24; step++) spiral(context, step / 24, half * 0.43, 0);
      for (let step = 24; step >= 0; step--) spiral(context, step / 24, half * 0.43, 0.24 * (step / 24));
      context.fill();
      context.restore();
    }
  },
};

function spiral(context: CanvasRenderingContext2D, through: number, reach: number, lag: number) {
  const angle = through * 1.9 + lag;
  const out = reach * (0.12 + 0.88 * through);
  context.lineTo(Math.cos(angle) * out, Math.sin(angle) * out);
}

/** A cloud scroll: a spiral with a tail trailing off to one side. */
function curl(context: CanvasRenderingContext2D, radius: number, side: number) {
  context.lineWidth = 5;
  context.beginPath();
  for (let step = 0; step <= 30; step++) {
    const angle = (step / 30) * TAU * 1.6;
    const out = radius * (0.12 + 0.62 * (step / 30));
    context.lineTo(side * Math.cos(angle) * out, Math.sin(angle) * out);
  }
  context.quadraticCurveTo(side * -radius * 1.4, radius * 0.9, side * -radius * 2.1, radius * 0.35);
  context.stroke();
}

/** The gong's face as heights: beaten metal, raised rings, a thunder fret round it and a whirl round the boss. */
export const BEATEN_BRONZE: CanvasLook = {
  size: 1024,
  seed: 31,
  linear: true,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#6c6c6c";
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 1500; index++)
      blot(
        context,
        random() * size,
        random() * size,
        8 + random() * 20,
        random() < 0.5 ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.13)",
      );
    context.translate(half, half);
    context.strokeStyle = "#fff";
    context.lineJoin = "round";
    for (const [radius, width] of [
      [0.93, 12],
      [0.72, 9],
      [0.4, 9],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, TAU);
      context.stroke();
    }
    context.lineWidth = 7;
    for (let fret = 0; fret < 24; fret++) {
      context.beginPath();
      for (const [along, out] of [
        [0, 0],
        [0, 1],
        [0.78, 1],
        [0.78, 0.25],
        [0.3, 0.25],
        [0.3, 0.62],
        [0.52, 0.62],
      ] as const) {
        const angle = ((fret + along) / 24) * TAU;
        const radius = half * (0.765 + 0.12 * out);
        context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.stroke();
    }
    for (let bolt = 0; bolt < 8; bolt++) {
      context.save();
      context.rotate((bolt / 8) * TAU);
      context.lineWidth = 9;
      context.beginPath();
      for (const [x, y] of [
        [0.45, 0.02],
        [0.54, -0.045],
        [0.555, 0.03],
        [0.67, -0.03],
      ] as const)
        context.lineTo(x * half, y * half);
      context.stroke();
      context.restore();
    }
  },
};

/** One folded paper streamer, white on nothing. */
export const PAPER: CanvasLook = {
  size: 64,
  height: 256,
  draw: (context, size) => {
    const step = size;
    for (let fold = 0; fold < 4; fold++) {
      const left = fold % 2 ? size * 0.36 : 0;
      context.fillStyle = fold % 2 ? "#d9d4c4" : "#f3efe2";
      context.beginPath();
      context.moveTo(left, fold * step);
      context.lineTo(left + size * 0.62, fold * step + size * 0.1);
      context.lineTo(left + size * 0.62, (fold + 1) * step);
      context.lineTo(left, (fold + 1) * step - size * 0.06);
      context.fill();
    }
  },
};

/** A bank of storm cloud: soft heaps, lit from above. */
export const THUNDERHEAD: CanvasLook = {
  size: 256,
  seed: 3,
  draw: (context, size, random) => {
    for (let heap = 0; heap < 46; heap++) {
      const angle = random() * TAU;
      const out = Math.sqrt(random()) * size * 0.27;
      const y = size * 0.52 + Math.sin(angle) * out * 0.55;
      const tone = Math.round(150 + 90 * (1 - y / size) + random() * 25);
      blot(
        context,
        size / 2 + Math.cos(angle) * out,
        y,
        size * (0.07 + random() * 0.13),
        `rgba(${tone},${tone},${tone},0.3)`,
      );
    }
  },
};
