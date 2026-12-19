import { useEffect, useMemo } from "react";
import { Float32BufferAttribute, ShapeGeometry } from "three";
import { TILE_HEIGHT, TILE_PITCH } from "@/features/shared/board/boardLayout";
import { slabBody, slabShape, type SlabOutline } from "@/features/shared/board/slab";

const BEVEL = 0.05;

/** The top face's texture runs along `heading` so the rune points the way; a flat copy carries the glow. */
export function useSlabGeometry(outline: SlabOutline, heading: number, spread = 1) {
  const key = `${outline.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).join(";")}|${heading.toFixed(3)}|${spread}`;
  const shapes = useMemo(() => {
    const body = slabBody(outline, TILE_HEIGHT, BEVEL).translate(0, -TILE_HEIGHT / 2, 0);
    const face = new ShapeGeometry(slabShape(outline, BEVEL * 0.6)).rotateX(-Math.PI / 2);
    // u along the way, v across it (canvas y towards the way's right), a TILE_PITCH square per texture (`spread` times that).
    const span = TILE_PITCH * spread;
    const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
    const position = face.getAttribute("position");
    const uv: number[] = [];
    for (let index = 0; index < position.count; index++) {
      const [x, z] = [position.getX(index), position.getZ(index)];
      uv.push(0.5 + (x * cos + z * sin) / span, 0.5 - (-x * sin + z * cos) / span);
    }
    face.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    const glow = new ShapeGeometry(slabShape(outline)).rotateX(-Math.PI / 2);
    return { body, face, glow };
    // The key stands for the outline, heading and spread.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(
    () => () => {
      shapes.body.dispose();
      shapes.face.dispose();
      shapes.glow.dispose();
    },
    [shapes],
  );
  return shapes;
}
