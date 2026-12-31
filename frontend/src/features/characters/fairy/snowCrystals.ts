import { useMemo } from "react";
import { DoubleSide, MeshBasicMaterial, PlaneGeometry, type Color } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "../shared/disposal";
import { ADDITIVE } from "../shared/additive";

const CRYSTAL = { size: 128, draw: drawCrystal, linear: true };

/** Six-armed snow crystals to scatter with an instanced mesh, `size` across; `glowing` ones add their light. */
export function useSnowCrystals(size: number, color: Color, glowing = false) {
  const map = useCanvasTexture(CRYSTAL);
  const crystals = useMemo(
    () => ({
      geometry: new PlaneGeometry(size, size),
      material: new MeshBasicMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: DoubleSide,
        ...(glowing ? ADDITIVE : {}),
      }),
    }),
    [size, color, map, glowing],
  );
  useDisposables(crystals);
  return crystals;
}

function drawCrystal(context: CanvasRenderingContext2D, size: number) {
  const reach = size * 0.46;
  context.translate(size / 2, size / 2);
  context.strokeStyle = context.fillStyle = "white";
  context.lineCap = "round";
  // A breath of frost round it, so from afar it still reads as a soft flake.
  const frost = context.createRadialGradient(0, 0, 0, 0, 0, reach);
  frost.addColorStop(0, "rgba(255,255,255,0.75)");
  frost.addColorStop(0.35, "rgba(255,255,255,0.2)");
  frost.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = frost;
  context.fillRect(-size / 2, -size / 2, size, size);
  for (let arm = 0; arm < 6; arm++) {
    context.lineWidth = size * 0.04;
    line(context, 0, 0, 0, -reach);
    context.lineWidth = size * 0.028;
    for (const [out, long] of [
      [0.34, 0.2],
      [0.56, 0.26],
      [0.78, 0.15],
    ] as const)
      for (const side of [-1, 1])
        line(context, 0, -reach * out, side * reach * long * 0.87, -reach * (out + long * 0.5));
    context.rotate(Math.PI / 3);
  }
}

function line(context: CanvasRenderingContext2D, x: number, y: number, toX: number, toY: number) {
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(toX, toY);
  context.stroke();
}
