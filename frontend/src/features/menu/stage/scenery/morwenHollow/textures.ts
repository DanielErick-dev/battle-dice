import { type Painter } from "@/features/shared/three/canvasTexture";

/** Red with pale warts; on a hemisphere's UVs the top of the canvas is the cap's crown. */
export const paintToadstoolCap: Painter = (context, size, random) => {
  const gradient = context.createLinearGradient(0, 0, 0, size / 2);
  gradient.addColorStop(0, "#d9182a");
  gradient.addColorStop(1, "#7a0a14");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  context.fillStyle = "#f3e6d4";
  for (let wart = 0; wart < 22; wart++) {
    context.beginPath();
    context.arc(random() * size, random() * size * 0.42, 2 + random() * 4, 0, Math.PI * 2);
    context.fill();
  }
};
