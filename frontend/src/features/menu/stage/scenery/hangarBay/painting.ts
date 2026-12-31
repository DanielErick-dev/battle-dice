import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";

const TAU = Math.PI * 2;

/** The deck: machined plates in rings, their edges rubbed bright, oil and scuffs over them. */
export const DECK: CanvasLook = {
  size: 1024,
  seed: 17,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#07090c";
    context.fillRect(0, 0, size, size);
    context.save();
    context.translate(half, half);
    const rings = [0, 0.24, 0.5, 0.76, 1.02, 1.5];
    rings.slice(1).forEach((outer, ring) => {
      const inner = rings[ring]!;
      const plates = ring === 0 ? 1 : 4 + ring * 4;
      for (let plate = 0; plate < plates; plate++) {
        const tone = 34 + random() * 16;
        const gap = ring === 0 ? 0 : 0.006 / outer;
        const start = (ring % 2) * (TAU / plates / 2);
        const [from, to] = [start + (plate / plates) * TAU + gap, start + ((plate + 1) / plates) * TAU - gap];
        const outline = (inset: number) => {
          context.beginPath();
          context.arc(0, 0, half * (outer - 0.006 - inset), from + inset, to - inset);
          context.arc(0, 0, half * (inner + 0.006 + inset), to - inset, from + inset, true);
          context.closePath();
        };
        outline(0);
        context.fillStyle = `rgb(${Math.round(tone * 0.92)},${Math.round(tone)},${Math.round(tone * 1.12)})`;
        context.fill();
        outline(0.004);
        context.strokeStyle = "rgba(170,190,208,0.22)";
        context.lineWidth = 1.6;
        context.stroke();
        if (ring === 0) continue;
        for (const [along, out] of [
          [0.07, 0.12],
          [0.93, 0.12],
          [0.07, 0.88],
          [0.93, 0.88],
        ] as const) {
          const turn = from + (to - from) * along;
          const reach = half * (inner + (outer - inner) * out);
          context.beginPath();
          context.arc(Math.cos(turn) * reach, Math.sin(turn) * reach, 5, 0, TAU);
          context.fillStyle = "#0a0c10";
          context.fill();
          context.strokeStyle = "rgba(190,206,220,0.35)";
          context.stroke();
        }
      }
    });
    context.restore();
    for (let index = 0; index < 90; index++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.01 + random() * 0.08),
        random() < 0.7 ? "rgba(0,0,0,0.26)" : "rgba(150,170,190,0.07)",
      );
    for (let scuff = 0; scuff < 420; scuff++) {
      const [x, y, turn, long] = [random() * size, random() * size, random() * TAU, 6 + random() * 50];
      context.strokeStyle = random() < 0.5 ? "rgba(190,205,220,0.12)" : "rgba(0,0,0,0.35)";
      context.lineWidth = 0.5 + random();
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
      context.stroke();
    }
  },
};

/** The mask of what lights up in the deck: circuit traces running out to a graduated ring. */
export const CIRCUITS: CanvasLook = {
  size: 1024,
  linear: true,
  seed: 8,
  draw: (context, size, random) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.strokeStyle = context.fillStyle = "#fff";
    context.lineCap = "round";
    const arc = (radius: number, width: number, from = 0, to = TAU) => {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, from, to);
      context.stroke();
    };
    arc(0.95, 6);
    arc(0.3, 5);
    for (let mark = 0; mark < 120; mark++) {
      const turn = (mark / 120) * TAU;
      const [inner, outer] = [half * (mark % 10 ? 0.905 : 0.865), half * 0.93];
      context.lineWidth = mark % 10 ? 2 : 5;
      context.beginPath();
      context.moveTo(Math.cos(turn) * inner, Math.sin(turn) * inner);
      context.lineTo(Math.cos(turn) * outer, Math.sin(turn) * outer);
      context.stroke();
    }
    // Each trace runs straight out, steps round a little, and ends in a pad.
    for (let trace = 0; trace < 44; trace++) {
      let turn = (trace / 44) * TAU;
      let reach = 0.3;
      const end = 0.5 + random() * 0.32;
      context.lineWidth = trace % 4 ? 2.6 : 5;
      while (reach < end) {
        const next = Math.min(end, reach + 0.06 + random() * 0.14);
        context.beginPath();
        context.moveTo(Math.cos(turn) * half * reach, Math.sin(turn) * half * reach);
        context.lineTo(Math.cos(turn) * half * next, Math.sin(turn) * half * next);
        context.stroke();
        reach = next;
        if (reach >= end) break;
        const step = (random() < 0.5 ? -1 : 1) * (TAU / 88);
        arc(reach, context.lineWidth, Math.min(turn, turn + step), Math.max(turn, turn + step));
        turn += step;
      }
      context.beginPath();
      context.arc(Math.cos(turn) * half * reach, Math.sin(turn) * half * reach, 7, 0, TAU);
      context.fill();
    }
  },
};
