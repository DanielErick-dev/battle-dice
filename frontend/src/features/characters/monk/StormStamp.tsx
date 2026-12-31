"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState, type RefObject } from "react";
import { DoubleSide, Vector3, type Group, type Mesh, type MeshBasicMaterial } from "three";
import type { Acting } from "../core/acting";
import { FIGURE_HEIGHT } from "../core/figure";
import { AdditiveMaterial } from "../shared/additive";
import { jag, stripsGeometry, writeStrip } from "../shared/boltStrips";
import { useDisposables } from "../shared/disposal";
import { useGlowColor } from "../shared/glowColor";
import { noise } from "../shared/hash";
import { useSoftDisc } from "../shared/softDisc";
import { DustPuff } from "../tenzai/DustPuff";
import { GroundMark } from "../tenzai/GroundMark";
import { boltAt, BOLTS, STORM_SECONDS } from "./stampBolts";

const POINTS = 9;
/** Shares of his height: how high the bolts fall from, how far one crawls along the ground, and their half-widths. */
const SKY = 2.6;
const CRAWL = 0.16;
const GLOW = 0.016;
const CORE = 0.005;
const FLASH = 0.42;
/** Times a second a bolt jumps to a new shape. */
const FLICKER = 20;

const points = Array.from({ length: POINTS }, () => new Vector3());
const [from, to] = [new Vector3(), new Vector3()];

/** Sparks crawl in to his feet as he gathers; at his stamp (`at` seconds in) the ground cracks and lightning rings him. */
export function StormStamp({
  size,
  color,
  at,
  acting,
}: {
  size: number;
  color: string;
  at: number;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const flashes = useRef<(Mesh | null)[]>([]);
  const [stamped, setStamped] = useState(false);
  const disc = useSoftDisc();
  const glow = useGlowColor(color, 1.6);
  const strips = useMemo(() => ({ glow: stripsGeometry(BOLTS, POINTS), core: stripsGeometry(BOLTS, POINTS) }), []);
  useDisposables(strips);
  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node) return;
    const now = acting.current;
    const since = now?.clip === "intro" ? now.seconds - at : Infinity;
    node.visible = since < STORM_SECONDS;
    if (since >= 0 && since !== Infinity && !stamped) setStamped(true);
    if (!node.visible) return;
    const flick = Math.floor(clock.elapsedTime * FLICKER);
    for (let index = 0; index < BOLTS; index++) {
      const { x, z, bright, falling } = boltAt(index, since);
      const seed = flick * 1.3 + index * 17;
      to.set(x * size, 0.01, z * size);
      if (falling) from.set((x + (noise(index) - 0.5) * 0.5) * size, SKY * size, (z - 0.15) * size);
      else
        from
          .copy(to)
          .multiplyScalar(1 + CRAWL / Math.max(0.2, Math.hypot(x, z)))
          .setY(0.03 * size);
      node.localToWorld(from);
      node.localToWorld(to);
      points.forEach((point, k) => point.lerpVectors(from, to, k / (POINTS - 1)));
      jag(points, seed, size * (falling ? 1.8 : 0.5));
      const width = bright * (falling ? 1 : 0.35) * (0.7 + 0.3 * noise(seed)) * size;
      writeStrip(strips.glow, index, points, width * GLOW, camera.position, node);
      writeStrip(strips.core, index, points, width * CORE, camera.position, node);
      const flash = flashes.current[index];
      if (!flash) continue;
      flash.position.set(x * size, 0.012, z * size);
      (flash.material as MeshBasicMaterial).opacity = bright * (falling ? 0.9 : 0.25);
    }
  });
  return (
    <>
      <group ref={root} visible={false}>
        <mesh geometry={strips.glow} frustumCulled={false}>
          <AdditiveMaterial color={glow} side={DoubleSide} opacity={0.8} />
        </mesh>
        <mesh geometry={strips.core} frustumCulled={false}>
          <AdditiveMaterial color="#fffbe6" side={DoubleSide} />
        </mesh>
        {Array.from({ length: BOLTS }, (_, index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              flashes.current[index] = mesh;
            }}
            rotation-x={-Math.PI / 2}
          >
            <planeGeometry args={[FLASH * size, FLASH * size]} />
            <AdditiveMaterial map={disc} color={glow} opacity={0} />
          </mesh>
        ))}
      </group>
      {stamped && (
        <group scale={size / FIGURE_HEIGHT}>
          <GroundMark kind="cracks" size={3.4} seconds={2.4} />
          <DustPuff count={16} radius={1.1} seconds={1.3} />
        </group>
      )}
    </>
  );
}
