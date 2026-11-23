import { type CanvasLook } from "@/features/shared/three/canvasTexture";

function drawBubble(context: CanvasRenderingContext2D, size: number) {
  const centre = size / 2;
  context.strokeStyle = "rgba(255,255,255,0.9)";
  context.lineWidth = size * 0.08;
  context.beginPath();
  context.arc(centre, centre, centre * 0.8, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "rgba(255,255,255,0.9)";
  context.beginPath();
  context.arc(centre - centre * 0.3, centre - centre * 0.3, centre * 0.16, 0, Math.PI * 2);
  context.fill();
}

export const BUBBLE: CanvasLook = { size: 32, draw: drawBubble };
