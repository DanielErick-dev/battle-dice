import { Shape, ShapeGeometry } from "three";

/** A rose petal `length` long, its middle on the origin. */
export function petalGeometry(length = 1): ShapeGeometry {
  const shape = new Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(0.45, -0.3, 0.4, 0.35, 0, 0.5);
  shape.bezierCurveTo(-0.4, 0.35, -0.45, -0.3, 0, -0.5);
  return new ShapeGeometry(shape, 6).scale(length, length, length);
}
