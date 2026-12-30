import type { CanvasTexture } from "three";
import { canvasTexture, createCanvas, useCanvasTexture } from "../shared/canvas";
import { parkMiller } from "../shared/hash";

/** Charred ground with glowing cracks: black where it's dark, white along the embers (tinted by the emissive). */
function drawEmbers(): CanvasTexture {
  const size = 256;
  const { canvas, context } = createCanvas(size);
  context.fillStyle = "#050203";
  context.fillRect(0, 0, size, size);
  const random = parkMiller(29);
  context.lineCap = "round";
  for (let crack = 0; crack < 26; crack++) {
    let [x, y] = [random() * size, random() * size];
    context.strokeStyle = `rgba(255,255,255,${0.35 + random() * 0.5})`;
    context.lineWidth = 1 + random() * 2.5;
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 5; step++) {
      x += (random() - 0.5) * 50;
      y += (random() - 0.5) * 50;
      context.lineTo(x, y);
    }
    context.stroke();
  }
  return canvasTexture(canvas, true);
}

export function useEmberTexture(): CanvasTexture {
  return useCanvasTexture(drawEmbers);
}
