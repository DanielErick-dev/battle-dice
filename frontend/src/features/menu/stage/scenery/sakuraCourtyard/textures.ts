import { type Painter } from "@/features/shared/three/canvasTexture";

/** A ruled exercise-book page with a margin and lines of tidy notes. */
export const paintNotebookPage: Painter = (context, size, random) => {
  context.fillStyle = "#f6f2e8";
  context.fillRect(0, 0, size, size);
  context.strokeStyle = "rgba(110,150,210,0.55)";
  context.lineWidth = 1;
  for (let line = 14; line < size; line += 9) {
    context.beginPath();
    context.moveTo(0, line);
    context.lineTo(size, line);
    context.stroke();
  }
  context.strokeStyle = "rgba(230,110,140,0.7)";
  context.beginPath();
  context.moveTo(18, 0);
  context.lineTo(18, size);
  context.stroke();
  context.strokeStyle = "rgba(40,40,70,0.75)";
  for (let line = 14; line < size - 10; line += 9) {
    let x = 22;
    const end = 60 + random() * 62;
    context.beginPath();
    while (x < end) {
      const word = 6 + random() * 14;
      context.moveTo(x, line - 2);
      for (let step = 0; step < word; step += 2) context.lineTo(x + step, line - 2 - random() * 4);
      x += word + 4;
    }
    context.stroke();
  }
};
