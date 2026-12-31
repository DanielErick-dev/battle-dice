"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial, Shape, ShapeGeometry, SphereGeometry, type Group } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { flitAt, openAt } from "./blooming";
import { lotuses } from "./layout";

/** Lotuses a butterfly passes over from one rest to the next. */
const SKIPS = 3;

/** Butterflies of blue ice that come with the flowers and go from lotus to lotus, wings slowly fanning where they rest. */
export function Butterflies({ count, lotuses: planted, struck }: { count: number; lotuses: number; struck: Struck }) {
  const insect = useMemo(
    () => ({
      wing: wingGeometry(),
      body: joined([
        new SphereGeometry(0.007, 8, 6).scale(0.8, 0.8, 3.4),
        new SphereGeometry(0.007, 8, 6).translate(0, 0.002, 0.026),
      ]),
      glass: new MeshStandardMaterial({
        color: "#2f8dff",
        emissive: "#1a6dff",
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.82,
        side: DoubleSide,
      }),
      dark: new MeshStandardMaterial({ color: "#0c2a48", roughness: 0.4 }),
    }),
    [],
  );
  useDisposables(insect);
  const beds = useMemo(() => lotuses(planted), [planted]);
  const [bodies, bind] = useRefList<Group>();
  const [lefts, bindLeft] = useRefList<Group>();
  const [rights, bindRight] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    for (let index = 0; index < count; index++) {
      const body = bodies.current[index];
      if (!body) continue;
      const { stop, across, beating } = flitAt(t, index);
      const bed = (at: number) => beds[(index * 2 + at * SKIPS) % beds.length]!;
      const [from, to] = [bed(stop), bed(stop + 1)];
      const up = Math.sin(across * Math.PI);
      const flutter = up * Math.sin(t * 9 + index) * 0.03;
      const far = Math.hypot(to.x - from.x, to.z - from.z);
      // Out round the edge, never through her.
      const out = 1 + up * 0.12;
      body.position.set(
        (from.x + (to.x - from.x) * across) * out + flutter,
        from.size + (to.size - from.size) * across + 0.02 + up * (0.22 + far * 0.3) + flutter,
        (from.z + (to.z - from.z) * across) * out,
      );
      body.rotation.set(-0.25 * up, Math.atan2(to.x - from.x, to.z - from.z), flutter * 6, "YXZ");
      const bloomed = openAt(t, since, from.turn);
      body.scale.setScalar(Math.max(0.001, Math.min(1, bloomed)) * (1.25 + (index % 3) * 0.2));
      const fan = 0.75 + 0.5 * Math.sin(t * 1.7 + index * 2);
      const angle = fan * (1 - beating) + (0.35 + 0.95 * Math.sin(t * 24 + index)) * beating;
      lefts.current[index]?.rotation.set(0, 0, angle);
      rights.current[index]?.rotation.set(0, 0, -angle);
    }
  });

  return Array.from({ length: count }, (_, index) => (
    <group key={index} ref={bind(index)}>
      <mesh geometry={insect.body} material={insect.dark} />
      <group ref={bindLeft(index)}>
        <mesh geometry={insect.wing} material={insect.glass} />
      </group>
      <group ref={bindRight(index)} scale-x={-1}>
        <mesh geometry={insect.wing} material={insect.glass} />
      </group>
    </group>
  ));
}

/** The wings of one side, lying flat, out along +X: a broad fore wing and a rounder one behind it. */
function wingGeometry() {
  const fore = new Shape();
  fore.moveTo(0, 0.004);
  fore.bezierCurveTo(0.02, 0.05, 0.065, 0.075, 0.085, 0.066);
  fore.bezierCurveTo(0.09, 0.04, 0.062, 0.006, 0, -0.002);
  const hind = new Shape();
  hind.moveTo(0, 0.002);
  hind.bezierCurveTo(0.03, 0.006, 0.066, -0.008, 0.06, -0.034);
  hind.bezierCurveTo(0.05, -0.058, 0.03, -0.05, 0.026, -0.068);
  hind.bezierCurveTo(0.012, -0.05, 0.002, -0.02, 0, -0.006);
  return joined([fore, hind].map((shape) => new ShapeGeometry(shape, 10))).rotateX(Math.PI / 2);
}
