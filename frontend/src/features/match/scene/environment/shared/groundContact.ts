import { CanvasTexture } from "three";

/** Something standing on the ground: it darkens and dirties a soft disc round its foot. */
export interface ContactSpot {
  x: number;
  z: number;
  radius: number;
  /** 0 to 1: how dark right at its foot. */
  strength: number;
}

const PIXELS_PER_UNIT = 8;
const MAX_CANVAS = 2048;

/** Paints grime round everything planted in the ground and round each slab into a map over `bounds` (red = dark). */
export function paintGroundContact(
  spots: readonly ContactSpot[],
  slabs: readonly (readonly [number, number][])[],
  bounds: { minX: number; minZ: number; width: number; depth: number },
): CanvasTexture {
  const scale = Math.min(PIXELS_PER_UNIT, MAX_CANVAS / Math.max(bounds.width, bounds.depth));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(bounds.width * scale);
  canvas.height = Math.ceil(bounds.depth * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // The darker of two overlapping discs wins, so a thicket doesn't sink into a black hole.
    ctx.globalCompositeOperation = "lighten";
    const toCanvas = (x: number, z: number): [number, number] => [(x - bounds.minX) * scale, (z - bounds.minZ) * scale];
    for (const { x, z, radius, strength } of spots) {
      const [cx, cy] = toCanvas(x, z);
      const r = Math.max(1, radius * scale);
      const shade = Math.round(255 * Math.min(1, strength));
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      gradient.addColorStop(0, `rgb(${shade},${shade},${shade})`);
      gradient.addColorStop(0.45, `rgba(${shade},${shade},${shade},0.55)`);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.filter = `blur(${Math.max(1, scale * 0.12)}px)`;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(110,110,110,0.8)";
    ctx.lineWidth = scale * 0.32;
    for (const outline of slabs) {
      ctx.beginPath();
      outline.forEach(([x, z], index) => {
        const [px, py] = toCanvas(x, z);
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    }
    ctx.filter = "none";
  }
  return new CanvasTexture(canvas);
}
