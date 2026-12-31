"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial, type Group } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";

/** Each bat's circle round the Warden: radius, height, speed (negative flies the other way), start angle. */
const FLIGHTS = [
  [0.95, 1.55, 0.7, 0],
  [1.15, 1.25, -0.55, 1.3],
  [0.8, 1.85, 0.85, 2.6],
  [1.3, 1.65, 0.45, 3.9],
  [1.05, 1.1, -0.75, 5.1],
  [0.9, 2.05, -0.6, 0.7],
] as const;

/** A few bats wheeling round the shadow stage, wings beating; one shared geometry per part. */
export function Bats() {
  const parts = useMemo(() => {
    const wing = new BufferGeometry();
    // A scalloped bat wing from the shoulder outwards (x, z), drawn as a fan of triangles from the shoulder.
    const outline: [number, number][] = [
      [0, 0.02],
      [0.05, 0.03],
      [0.13, 0.015],
      [0.16, -0.02],
      [0.12, -0.03],
      [0.08, -0.04],
      [0.04, -0.035],
      [0, -0.02],
    ];
    const vertices = outline.slice(1).flatMap(([x, z], i) => [0, 0, 0, ...lift(outline[i]), x, 0, z]);
    wing.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    wing.computeVertexNormals();
    const material = new MeshStandardMaterial({ color: "#0b0910", roughness: 0.9, side: DoubleSide });
    return { wing, material };
  }, []);
  useDisposables(parts);
  return (
    <group>
      {FLIGHTS.map((flight, index) => (
        <Bat key={index} flight={flight} {...parts} />
      ))}
    </group>
  );
}

function lift(point: [number, number] | undefined): number[] {
  return point ? [point[0], 0, point[1]] : [0, 0, 0];
}

function Bat({
  flight: [radius, height, speed, start],
  wing,
  material,
}: {
  flight: readonly [number, number, number, number];
  wing: BufferGeometry;
  material: MeshStandardMaterial;
}) {
  const root = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!root.current || !left.current || !right.current) return;
    const time = clock.elapsedTime;
    const angle = start + time * speed;
    root.current.position.set(
      Math.cos(angle) * radius,
      height + Math.sin(time * 1.7 + start) * 0.12,
      Math.sin(angle) * radius,
    );
    // Faces along its circle, banking into the turn.
    root.current.rotation.set(0, -angle + (speed > 0 ? Math.PI : 0), speed > 0 ? -0.35 : 0.35);
    const beat = Math.sin(time * 14 + start * 3) * 0.9;
    left.current.rotation.z = beat;
    right.current.rotation.z = -beat;
  });
  return (
    <group ref={root}>
      <mesh material={material} scale={[0.025, 0.02, 0.06]}>
        <sphereGeometry args={[1, 6, 4]} />
      </mesh>
      <group ref={right}>
        <mesh geometry={wing} material={material} />
      </group>
      <group ref={left} scale={[-1, 1, 1]}>
        <mesh geometry={wing} material={material} />
      </group>
    </group>
  );
}
