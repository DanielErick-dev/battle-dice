import { type Painter } from "@/features/shared/three/canvasTexture";

/** A pointed leaf, white with a darker midrib, tinted per instance. */
export const paintLeaf: Painter = (context) => {
  const width = 64;
  const height = 40;
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.moveTo(2, height / 2);
  context.quadraticCurveTo(width * 0.45, -height * 0.15, width - 2, height / 2);
  context.quadraticCurveTo(width * 0.45, height * 1.15, 2, height / 2);
  context.fill();
  context.strokeStyle = "rgba(90,110,80,0.9)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(2, height / 2);
  context.lineTo(width - 6, height / 2);
  context.stroke();
};
