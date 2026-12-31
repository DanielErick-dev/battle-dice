"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3, type Group, type Material } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { evenAngles } from "../kit/geometry";
import { Flames } from "../kit/matchAssets";
import { joined, turned } from "../kit/turned";
import { SCALE } from "./layout";
import { weighing } from "./weighing";

const SIDES = [-1, 1] as const;
const PAN_FIRE = [
  { at: [0, 0.015, 0], width: 0.13, seed: 0 },
  { at: [-0.055, 0.01, 0.03], width: 0.08, seed: 1.7 },
  { at: [0.06, 0.01, -0.02], width: 0.085, seed: 3.1 },
] as const;

/** The golden scale standing behind her, a fire in each pan, always weighing. */
export function GreatScale({ gold, struck }: { gold: Material; struck: () => number | null }) {
  const beam = useRef<Group>(null);
  const pans = useRef<Group>(null);
  const geometries = useMemo(() => scaleGeometries(), []);
  useDisposables(geometries);

  useFrame(({ clock }) => {
    const { tilt, sway } = weighing(clock.elapsedTime, struck());
    beam.current?.rotation.set(0, 0, tilt);
    pans.current?.children.forEach((pan, index) => {
      const reach = SIDES[index]! * SCALE.arm;
      pan.position.set(reach * Math.cos(tilt), SCALE.pivot + reach * Math.sin(tilt), 0);
      pan.rotation.z = sway;
    });
  });

  return (
    <group position-z={SCALE.z}>
      <mesh geometry={geometries.post} material={gold} castShadow />
      <group ref={beam} position-y={SCALE.pivot}>
        <mesh geometry={geometries.beam} material={gold} castShadow />
      </group>
      <group ref={pans}>
        {SIDES.map((side) => (
          <group key={side}>
            <mesh geometry={geometries.pan} material={gold} castShadow />
            <group position-y={-SCALE.drop}>
              <Flames flames={PAN_FIRE} />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

function scaleGeometries() {
  const { pivot, arm, drop, pan } = SCALE;
  const post = joined([
    turned([
      [0, 0],
      [0.26, 0],
      [0.26, 0.035],
      [0.2, 0.05],
      [0.18, 0.085],
      [0.08, 0.11],
      [0.045, 0.17],
      [0.028, 0.3],
      [0.024, pivot * 0.42],
      [0.045, pivot * 0.43],
      [0.05, pivot * 0.445],
      [0.045, pivot * 0.46],
      [0.022, pivot * 0.47],
      [0.018, pivot - 0.12],
      [0.036, pivot - 0.09],
      [0.018, pivot - 0.05],
      [0.018, pivot + 0.06],
      [0.04, pivot + 0.1],
      [0.012, pivot + 0.17],
      [0, pivot + 0.24],
    ]),
  ]);
  // A bow with a lift in each arm, its tips curling up to hold the chains.
  const bow = SIDES.map((side) =>
    tube(
      [
        [0, 0],
        [0.18, 0.055],
        [0.42, 0.045],
        [0.72, -0.02],
        [0.94, -0.03],
        [1.03, 0.02],
        [1.0, 0.07],
        [0.95, 0.05],
      ].map(([x, y]) => [side * x! * arm, y! * 1.2, 0]),
      0.017,
      48,
    ),
  );
  const boss = new SphereGeometry(0.045, 20, 14);
  const chains = evenAngles(3, 0.5).flatMap((angle) => {
    const [x, z] = [Math.cos(angle) * pan * 0.94, Math.sin(angle) * pan * 0.94];
    // Links read as beads strung down the chain.
    const beads = Array.from({ length: 15 }, (_, index) => {
      const down = (index + 1) / 16;
      return new SphereGeometry(0.0085, 6, 5).translate(x * down, -0.02 - (drop - 0.02) * down, z * down);
    });
    return [
      tube(
        [
          [0, -0.02, 0],
          [x, -drop, z],
        ],
        0.0035,
        1,
      ),
      ...beads,
    ];
  });
  const dish = turned([
    [0, -0.075],
    [pan * 0.4, -0.066],
    [pan * 0.8, -0.035],
    [pan, 0.004],
    [pan * 1.04, 0.012],
    [pan * 1.02, 0.02],
    [pan * 0.96, 0.008],
    [pan * 0.75, -0.024],
    [0, -0.05],
  ]).translate(0, -drop, 0);
  return { post, beam: joined([...bow, boss]), pan: joined([...chains, dish]) };
}

function tube(points: readonly (readonly number[])[], radius: number, along: number) {
  const curve = new CatmullRomCurve3(points.map(([x = 0, y = 0, z = 0]) => new Vector3(x, y, z)));
  return new TubeGeometry(curve, along, radius, 8);
}
