import type { CanvasLook } from "@/features/shared/three/canvasTexture";
import type { GroundDressing } from "../kit/groundDressing";
import { blot, dot } from "../kit/painting";
import type { NoiseLook } from "../kit/textures";

/** A grave-digger's track of grey earth, bone chips and dead leaves under a sickly green. */
const GRAVE_GROUND: GroundDressing = {
  wash: { colour: "#6f8a6c", alpha: 0.35 },
  path: { kind: "dirt", colour: "rgba(80,74,64,0.9)", edge: "rgba(30,26,20,0.6)", width: [0.14, 0.26], wind: 0.05 },
  litter: [
    { shape: "shard", colours: ["rgba(225,215,190,0.9)"], count: 50, size: 4 },
    { shape: "leaf", colours: ["#4a3b2a", "#3a3020"], count: 60, size: 5 },
  ],
};
export const SOIL: NoiseLook = {
  base: [34, 27, 21],
  dark: [12, 10, 8],
  light: [62, 52, 40],
  fadeOut: true,
  dress: GRAVE_GROUND,
};
export const MOUND: NoiseLook = { base: [34, 27, 21], dark: [12, 10, 8], light: [62, 52, 40], fadeOut: false };

const TAU = Math.PI * 2;

/** The mask of the cracks his call opens in the earth, running out from under his feet and forking as they go. */
export const CRACKS: CanvasLook = {
  size: 1024,
  seed: 29,
  linear: true,
  draw: (context, size, random) => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(size / 2, size / 2);
    context.lineCap = "round";
    context.strokeStyle = "#fff";
    const crack = (x: number, y: number, heading: number, steps: number, width: number) => {
      for (let step = 0; step < steps; step++) {
        const [fromX, fromY] = [x, y];
        heading += (random() - 0.5) * 1.1;
        const stride = size * (0.012 + random() * 0.016);
        x += Math.cos(heading) * stride;
        y += Math.sin(heading) * stride;
        context.lineWidth = Math.max(0.8, width * (1 - step / steps) * (0.6 + random() * 0.8));
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(x, y);
        context.stroke();
        if (width > 3 && random() < 0.2)
          crack(x, y, heading + (random() < 0.5 ? 0.8 : -0.8), Math.round(steps * 0.45), width * 0.45);
      }
    };
    for (let index = 0; index < 11; index++) {
      const angle = (index / 11) * TAU + random() * 0.4;
      crack(Math.cos(angle) * size * 0.05, Math.sin(angle) * size * 0.05, angle, 15 + Math.floor(random() * 9), 9);
    }
  },
};

/** A pale moon with its dark seas, fading into its own haze. */
export const MOONFACE: CanvasLook = {
  size: 512,
  seed: 8,
  draw: (context, size, random) => {
    const [half, disc] = [size / 2, size * 0.3];
    const haze = context.createRadialGradient(half, half, disc * 0.9, half, half, half);
    haze.addColorStop(0, "rgba(150,176,158,0.5)");
    haze.addColorStop(0.35, "rgba(120,150,134,0.17)");
    haze.addColorStop(1, "rgba(120,150,134,0)");
    context.fillStyle = haze;
    context.fillRect(0, 0, size, size);
    context.beginPath();
    context.arc(half, half, disc, 0, TAU);
    context.clip();
    context.fillStyle = "#b9c4b2";
    context.fillRect(0, 0, size, size);
    for (let sea = 0; sea < 16; sea++) {
      const [angle, out] = [random() * TAU, Math.sqrt(random()) * disc * 0.8];
      blot(
        context,
        half + Math.cos(angle) * out,
        half + Math.sin(angle) * out,
        disc * (0.12 + random() * 0.34),
        "rgba(92,108,98,0.5)",
      );
    }
    for (let crater = 0; crater < 60; crater++) {
      const [angle, out] = [random() * TAU, Math.sqrt(random()) * disc];
      const [x, y, radius] = [half + Math.cos(angle) * out, half + Math.sin(angle) * out, 1 + random() * 5];
      dot(context, x, y, radius, "rgba(84,96,88,0.35)");
      dot(context, x - radius * 0.25, y - radius * 0.25, radius * 0.7, "rgba(214,222,206,0.4)");
    }
    const limb = context.createRadialGradient(half, half, disc * 0.6, half, half, disc);
    limb.addColorStop(0, "rgba(20,30,26,0)");
    limb.addColorStop(1, "rgba(20,30,26,0.55)");
    context.fillStyle = limb;
    context.fillRect(0, 0, size, size);
  },
};
