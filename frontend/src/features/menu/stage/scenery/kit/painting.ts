import type { CanvasLook } from "@/features/shared/three/canvasTexture";

/** A soft round smudge fading to nothing at its rim. */
export function blot(context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** A filled circle. */
export function dot(context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) {
  context.fillStyle = colour;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

/** A "#rrggbb" colour scaled by `factor` (under 1 darker, over 1 lighter), as rgb(). */
export function shade(hex: string, factor: number): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.min(255, Math.round(((value >> shift) & 255) * factor));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

/** A bank of cloud, grey for tinting: soft heaps, lit from above. */
export const THUNDERHEAD: CanvasLook = {
  size: 256,
  seed: 3,
  draw: (context, size, random) => {
    for (let heap = 0; heap < 46; heap++) {
      const angle = random() * Math.PI * 2;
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
