"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, NormalBlending, Vector3, type InterleavedBufferAttribute } from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { useDisposables } from "../shared/disposal";
import { fade, handOf, heartOf, type FigureAnchors } from "./anchors";

/** Points along the curve; written in place every frame, so the GPU buffer is never rebuilt. */
const POINTS = 24;
/** How far a slack thread hangs below the straight line, per unit of its length. */
const SAG = 0.18;
/** Over 1 so the bloom catches them. */
const CORE = new Color("#e11d48").multiplyScalar(1.4);
const GLOW = new Color("#fb7185").multiplyScalar(2.2);

interface CharmThreadProps {
  figures: FigureAnchors;
  /** Her id, and the charmed one's. */
  from: string;
  to: string;
  /** Their tiles, while a figure isn't up. */
  fallbackFrom: readonly number[];
  fallbackTo: readonly number[];
  /** Taut and bright: she's pulling them (her Ball). */
  pulled: boolean;
}

/** A crimson thread from her hand to a charmed one's heart, following both live; slack and faint unless pulled. */
export function CharmThread({ figures, from, to, fallbackFrom, fallbackTo, pulled }: CharmThreadProps) {
  const lines = useMemo(
    () => ({ core: threadLine(CORE, 0.018, 0.95, false), glow: threadLine(GLOW, 0.045, 0.35, true) }),
    [],
  );
  useDisposables([lines.core.geometry, lines.core.material, lines.glow.geometry, lines.glow.material]);
  const points = useMemo(() => ({ start: new Vector3(), end: new Vector3(), mid: new Vector3() }), []);
  const tension = useRef(0);

  useFrame(({ clock }, delta) => {
    const { start, end, mid } = points;
    handOf(start, figures, from, fallbackFrom);
    heartOf(end, figures, to, start, fallbackTo);
    tension.current += ((pulled ? 1 : 0) - tension.current) * Math.min(1, delta * 4);
    const length = start.distanceTo(end);
    const sway = Math.sin(clock.elapsedTime * 1.3 + length) * 0.08 * (1 - tension.current);
    mid.lerpVectors(start, end, 0.5).setY(mid.y - (length * SAG * (1 - tension.current) - sway));
    bendLine(lines.core, start, mid, end);
    bendLine(lines.glow, start, mid, end);
    fade(lines.glow.material, 0.35 + tension.current * 0.5 + Math.sin(clock.elapsedTime * 3) * 0.05);
  });

  return (
    <group>
      <primitive object={lines.core} />
      <primitive object={lines.glow} />
    </group>
  );
}

/** A line in world units (it thins with distance like a real thread), its buffer made once. */
function threadLine(color: Color, width: number, opacity: number, glow: boolean): Line2 {
  const geometry = new LineGeometry();
  geometry.setPositions(new Float32Array(POINTS * 3));
  const material = new LineMaterial({
    color,
    linewidth: width,
    worldUnits: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: glow ? AdditiveBlending : NormalBlending,
    toneMapped: false,
  });
  const line = new Line2(geometry, material);
  line.frustumCulled = false;
  return line;
}

/** Lays a quadratic curve from `start` over `mid` to `end` into the line's segments. */
function bendLine(line: Line2, start: Vector3, mid: Vector3, end: Vector3): void {
  const attribute = line.geometry.attributes.instanceStart as InterleavedBufferAttribute;
  const array = attribute.data.array as Float32Array;
  for (let index = 0; index < POINTS; index++) {
    const t = index / (POINTS - 1);
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    const x = a * start.x + b * mid.x + c * end.x;
    const y = a * start.y + b * mid.y + c * end.y;
    const z = a * start.z + b * mid.z + c * end.z;
    // Each segment holds its start and its end: a point ends one segment and starts the next.
    if (index > 0) put(array, (index - 1) * 6 + 3, x, y, z);
    if (index < POINTS - 1) put(array, index * 6, x, y, z);
  }
  attribute.data.needsUpdate = true;
}

function put(array: Float32Array, at: number, x: number, y: number, z: number): void {
  array[at] = x;
  array[at + 1] = y;
  array[at + 2] = z;
}
