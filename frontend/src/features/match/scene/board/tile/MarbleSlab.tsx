"use client";

import { useEffect, useMemo, type Ref } from "react";
import { MeshStandardMaterial, Path, ShapeGeometry, Vector2 } from "three";
import { useDisposable, useDisposables } from "@/features/characters/shared/disposal";
import { TILE_HEIGHT } from "@/features/shared/board/tileSize";
import { slabBody, slabShape, type SlabOutline } from "@/features/shared/board/slab";
import { withMarble } from "../../realm/scenery/marble";
import { outlineKey } from "./PathSlab";

/** Warmer and deeper than the promenade it's set in, so the way reads from afar. */
const ALABASTER = "#d3c1a0";
const BEVEL = 0.07;
/** The joint left round each slab, and the gold line let into its top: from here in, and how wide. */
const JOINT = 0.05;
const INLAY_IN = 0.2;
const INLAY_WIDTH = 0.055;

interface MarbleSlabProps {
  outline: SlabOutline;
  materialRef: Ref<MeshStandardMaterial>;
  /** What it lights up in when flashed or hovered (see TileMesh). */
  emissive: string;
}

/** One slab of heaven's way: polished alabaster with a line of gold let into it. */
export function MarbleSlab({ outline, materialRef, emissive }: MarbleSlabProps) {
  const key = outlineKey(outline);
  const shapes = useMemo(() => {
    const body = slabBody(drawnIn(outline, JOINT), TILE_HEIGHT, BEVEL).translate(0, -TILE_HEIGHT / 2, 0);
    const line = slabShape(drawnIn(outline, INLAY_IN));
    line.holes.push(new Path(slabShape(drawnIn(outline, INLAY_IN + INLAY_WIDTH)).getPoints() as Vector2[]));
    return { body, inlay: new ShapeGeometry(line).rotateX(-Math.PI / 2) };
    // The key stands for the outline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useDisposables(shapes);
  const stone = useDisposable(
    useMemo(() => withMarble(new MeshStandardMaterial({ color: ALABASTER, roughness: 0.3 })), []),
  );
  useEffect(() => void stone.emissive.set(emissive), [stone, emissive]);
  return (
    <>
      <mesh geometry={shapes.body} castShadow receiveShadow>
        <primitive object={stone} ref={materialRef} attach="material" />
      </mesh>
      <mesh geometry={shapes.inlay} position-y={TILE_HEIGHT / 2 + 0.003} receiveShadow>
        <meshStandardMaterial color="#d9a743" roughness={0.28} metalness={0.95} />
      </mesh>
    </>
  );
}

/** The outline with every side moved `by` towards the middle. */
export function drawnIn(outline: SlabOutline, by: number): [number, number][] {
  const sides = outline.map(([ax, az], index) => {
    const [bx, bz] = outline[(index + 1) % outline.length]!;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    // Whichever side of it the middle (the origin) lies.
    const [nx, nz] = [-(bz - az) / length, (bx - ax) / length];
    const inward = -(ax * nx + az * nz) >= 0 ? 1 : -1;
    return { x: ax + nx * by * inward, z: az + nz * by * inward, dx: (bx - ax) / length, dz: (bz - az) / length };
  });
  return sides.map((side, index) => {
    const before = sides[(index + sides.length - 1) % sides.length]!;
    const cross = before.dx * side.dz - before.dz * side.dx;
    // Nearly in line: no corner to cross at.
    if (Math.abs(cross) < 0.05) return [side.x, side.z];
    const along = ((side.x - before.x) * side.dz - (side.z - before.z) * side.dx) / cross;
    return [before.x + before.dx * along, before.z + before.dz * along];
  });
}
