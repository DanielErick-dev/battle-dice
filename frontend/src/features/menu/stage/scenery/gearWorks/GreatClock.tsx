"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  MeshStandardMaterial,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Group,
  type Material,
} from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { GLOW } from "../kit/materials";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { beatAt, pendulumAt, REWIND_BEATS } from "./clockwork";
import { gear } from "./gears";
import { CLOCK, PENDULUM, TRAIN, TRAIN_TOOTH, trainAt } from "./layout";
import { HOUR_RING } from "./painting";

/** Beats in one turn of each hand. */
const MINUTE = 60;
const HOUR = 720;
/** What the hands show once time runs on again (see REWIND_BEATS): ten past ten, framing his head. */
const SHOWN = { minute: (10 + REWIND_BEATS) / MINUTE, hour: 10.17 / 12 + REWIND_BEATS / HOUR };

/** The skeleton clock behind him: its hour ring, the wheels that drive it, two hands and a pendulum, all on one beat. */
export function GreatClock({
  brass,
  copper,
  steel,
  struck,
}: Record<"brass" | "copper" | "steel", Material> & { struck: Struck }) {
  const face = useCanvasTexture(HOUR_RING);
  const disc = useSoftDisc();
  const geometries = useMemo(() => clockGeometries(), []);
  useDisposables(geometries);
  const hours = useMemo(
    () =>
      new MeshStandardMaterial({
        map: face,
        emissiveMap: face,
        emissive: "#ffb257",
        emissiveIntensity: 1.1,
        roughness: 0.4,
        metalness: 0.4,
        side: DoubleSide,
      }),
    [face],
  );
  useDisposables(hours);
  const [wheels, bindWheel] = useRefList<Group>();
  const minute = useRef<Group>(null);
  const hour = useRef<Group>(null);
  const pendulum = useRef<Group>(null);

  useFrame(() => {
    const since = struck();
    const beat = beatAt(since);
    trainAt(beat).forEach((turned, index) => wheels.current[index]?.rotation.set(0, 0, turned));
    minute.current?.rotation.set(0, 0, -(SHOWN.minute + beat / MINUTE) * Math.PI * 2);
    hour.current?.rotation.set(0, 0, -(SHOWN.hour + beat / HOUR) * Math.PI * 2);
    pendulum.current?.rotation.set(0, 0, pendulumAt(since));
  });

  return (
    <group position={[0, CLOCK.y, CLOCK.z]}>
      <mesh position-z={-0.2} renderOrder={-2}>
        <planeGeometry args={[CLOCK.radius * 2.7, CLOCK.radius * 2.7]} />
        <meshBasicMaterial map={disc} color="#ff9a3c" opacity={0.34} {...GLOW} />
      </mesh>
      <mesh geometry={geometries.face} material={hours} />
      <mesh geometry={geometries.frame} material={brass} />
      {TRAIN.map(({ x, y }, index) => (
        <group key={index} ref={bindWheel(index)} position={[x, y, -0.09]}>
          <mesh geometry={geometries.wheels[index]} material={index % 2 ? copper : brass} />
        </group>
      ))}
      <group ref={pendulum} position-z={0.03}>
        <mesh geometry={geometries.pendulum} material={brass} />
      </group>
      <group ref={hour} position-z={0.07}>
        <mesh geometry={geometries.hour} material={steel} />
      </group>
      <group ref={minute} position-z={0.1}>
        <mesh geometry={geometries.minute} material={steel} />
      </group>
      <mesh geometry={geometries.boss} material={brass} position-z={0.1} />
    </group>
  );
}

function clockGeometries() {
  const { radius, band } = CLOCK;
  const rims = [
    [radius, 0.028],
    [radius - band, 0.018],
  ] as const;
  return {
    face: new RingGeometry(radius - band, radius, 128),
    frame: joined(rims.map(([out, thick]) => new TorusGeometry(out, thick, 12, 128))),
    wheels: TRAIN.map(({ teeth, spokes }) => gear(teeth, TRAIN_TOOTH, 0.05, spokes)),
    pendulum: joined([
      new CylinderGeometry(0.009, 0.009, PENDULUM.length, 8).translate(0, -PENDULUM.length / 2, 0),
      new CylinderGeometry(PENDULUM.bob, PENDULUM.bob, 0.03, 48).rotateX(Math.PI / 2).translate(0, -PENDULUM.length, 0),
      new TorusGeometry(PENDULUM.bob, 0.014, 8, 48).translate(0, -PENDULUM.length, 0),
      new SphereGeometry(PENDULUM.bob * 0.42, 24, 12).scale(1, 1, 0.5).translate(0, -PENDULUM.length, 0.015),
    ]),
    minute: hand(radius - band * 0.4, 0.05),
    hour: hand(radius * 0.72, 0.07),
    boss: new SphereGeometry(0.06, 24, 12).scale(1, 1, 0.5),
  };
}

/** A Breguet hand pointing up: a long blade with a ring near its tip, and a short tail. */
function hand(length: number, width: number): BufferGeometry {
  const blade = new Shape();
  const eye = length * 0.7;
  blade.moveTo(-width * 0.32, -length * 0.16);
  blade.lineTo(width * 0.32, -length * 0.16);
  blade.lineTo(width * 0.5, 0);
  blade.lineTo(width * 0.18, eye);
  blade.lineTo(width * 0.3, eye + width * 1.1);
  blade.lineTo(0, length);
  blade.lineTo(-width * 0.3, eye + width * 1.1);
  blade.lineTo(-width * 0.18, eye);
  blade.lineTo(-width * 0.5, 0);
  blade.closePath();
  return joined([
    new ExtrudeGeometry(blade, { depth: 0.012, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }),
    new TorusGeometry(width * 0.8, width * 0.2, 8, 32).translate(0, eye, 0.006),
  ]);
}
