"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Mesh, type Group, type Material, type PointLight } from "three";
import { clamp01, easeOutCubic } from "@/features/characters/shared/easing";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Flames } from "../kit/matchAssets";
import { flicker } from "../kit/motion";
import { turned } from "../kit/turned";
import { columnGeometries } from "./columnGeometry";
import { Doves } from "./Doves";
import { Ivy } from "./Ivy";
import { SHORT, TALL } from "./layout";

const SIDES = [1, -1] as const;
const RISE_SECONDS = 0.95;
/** The short ones follow the tall, and their fires catch once they stand. */
const FOLLOW = 0.3;
const CATCH_SECONDS = 0.5;
/** Radians they shudder by as they push up out of the marble. */
const SHUDDER = 0.014;
const BOWL = 0.17;
const FIRE = [
  { at: [0, 0, 0], width: 0.2, seed: 0 },
  { at: [-0.07, -0.01, 0.04], width: 0.13, seed: 1.3 },
  { at: [0.075, -0.01, 0.02], width: 0.14, seed: 2.9 },
  { at: [0.01, -0.01, -0.07], width: 0.13, seed: 4.4 },
] as const;
const FLICKER = { slow: [0.12, 3.1], fast: [0.08, 13] } as const;
const LIGHT = 1.7;

/** Her columns, up out of the marble as her sword strikes it: `struck` reads the seconds since, null before. */
export function RisingColumns({
  marble,
  gold,
  struck,
}: {
  marble: Material;
  gold: Material;
  struck: () => number | null;
}) {
  const geometries = useMemo(
    () => ({
      tall: columnGeometries(TALL.height, TALL.radius),
      short: columnGeometries(SHORT.height, SHORT.radius),
      bowl: turned([
        [0, 0],
        [0.07, 0],
        [0.05, 0.025],
        [0.1, 0.05],
        [BOWL * 0.92, 0.1],
        [BOWL, 0.135],
        [BOWL * 1.03, 0.14],
        [BOWL * 0.94, 0.14],
        [BOWL * 0.85, 0.11],
        [0, 0.085],
      ]),
    }),
    [],
  );
  useDisposables(geometries);
  const tall = useRef<Group>(null);
  const short = useRef<Group>(null);
  const fires = useRef<(Group | null)[]>([]);
  const lights = useRef<(PointLight | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck() ?? -1;
    raise(tall.current, since, TALL.height, t);
    raise(short.current, since - FOLLOW, SHORT.height + 0.2, t);
    const lit = clamp01((since - FOLLOW - RISE_SECONDS * 0.8) / CATCH_SECONDS);
    fires.current.forEach((fire) => {
      fire?.scale.setScalar(Math.max(0.001, lit));
    });
    lights.current.forEach((light, index) => {
      if (light) light.intensity = LIGHT * lit * flicker(t, FLICKER, index * 2.1, index);
    });
  });

  return (
    <>
      <group ref={tall}>
        {SIDES.map((side) => (
          <group key={side} position={[side * TALL.x, 0, TALL.z]}>
            <mesh geometry={geometries.tall.marble} material={marble} castShadow receiveShadow />
            <mesh geometry={geometries.tall.gold} material={gold} />
            <Ivy radius={TALL.radius} height={TALL.height * 0.86} seed={side > 0 ? 7 : 12} struck={struck} />
          </group>
        ))}
        <Doves struck={struck} />
      </group>
      <group ref={short}>
        {SIDES.map((side, index) => (
          <group key={side} position={[side * SHORT.x, 0, SHORT.z]}>
            <mesh geometry={geometries.short.marble} material={marble} castShadow receiveShadow />
            <mesh geometry={geometries.short.gold} material={gold} />
            <group position-y={SHORT.height}>
              <mesh geometry={geometries.bowl} material={gold} castShadow />
              <group
                ref={(fire) => {
                  fires.current[index] = fire;
                }}
                position-y={0.1}
              >
                <Flames flames={FIRE} />
              </group>
              <pointLight
                ref={(light) => {
                  lights.current[index] = light;
                }}
                color="#ffb05a"
                distance={3}
                decay={2}
                position={[-side * 0.12, 0.35, 0.1]}
              />
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

function raise(pair: Group | null, since: number, height: number, t: number) {
  if (!pair) return;
  const up = clamp01(since / RISE_SECONDS);
  // Sunk, and then out of the floor's mirror too; its lights never hide, or showing up they'd recompile the whole scene.
  if (pair.userData.shown !== up > 0) {
    pair.userData.shown = up > 0;
    pair.traverse((piece) => {
      if (piece instanceof Mesh) piece.visible = up > 0;
    });
  }
  pair.position.y = -height * (1 - easeOutCubic(up));
  const shudder = up > 0 && up < 1 ? SHUDDER * (1 - up) : 0;
  pair.children.forEach((column, index) => {
    column.rotation.z = Math.sin(t * 40 + index * 2) * shudder;
  });
}
