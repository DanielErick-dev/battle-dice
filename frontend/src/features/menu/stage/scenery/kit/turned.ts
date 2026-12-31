import { LatheGeometry, Vector2, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A shape turned on a lathe, its profile given as [out, up]. */
export function turned(profile: readonly (readonly [number, number])[], sides = 48): BufferGeometry {
  return new LatheGeometry(
    profile.map(([out, up]) => new Vector2(out, up)),
    sides,
  );
}

/** One geometry out of several, which it frees; extruded shapes carry no index, so with one of those none keep theirs. */
export function joined(parts: BufferGeometry[]): BufferGeometry {
  const loose = parts.some((part) => !part.index);
  const alike = parts.map((part) => (loose && part.index ? part.toNonIndexed() : part));
  const whole = mergeGeometries(alike);
  for (const part of new Set([...parts, ...alike])) part.dispose();
  return whole;
}
