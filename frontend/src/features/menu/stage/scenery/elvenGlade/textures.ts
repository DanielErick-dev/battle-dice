import { type Painter } from "@/features/shared/three/canvasTexture";

/** A fern frond on transparent: a stalk with paired leaflets shrinking towards the tip. */
export const paintFrond: Painter = (context, size, random) => {
  const width = 128;
  const height = 384;
  context.strokeStyle = "#3d5a1c";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(width / 2, height);
  context.lineTo(width / 2, 6);
  context.stroke();
  for (let y = height - 20; y > 10; y -= 14) {
    const along = 1 - y / height;
    const reach = (width / 2 - 6) * Math.sin(Math.PI * Math.min(1, 0.25 + along * 0.85)) * (1 - along * 0.55);
    for (const side of [-1, 1]) {
      const shade = 90 + random() * 50;
      context.fillStyle = `rgb(${shade * 0.45},${shade},${shade * 0.3})`;
      context.save();
      context.translate(width / 2, y);
      context.rotate(side * -0.35);
      context.beginPath();
      context.ellipse((side * reach) / 2, 0, reach / 2, 5.5, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
};
