"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  type InstancedMesh,
  Matrix4,
  Object3D,
  type PointLight,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { type PropId, useFittedProp } from "@/features/characters/core/props";
import { useDisposable } from "@/features/characters/shared/disposal";
import { groundPhoto } from "@/features/match/scene/environment/island/groundTextures";
import { Embers } from "@/features/match/scene/environment/shared/Embers";
import { Fires } from "@/features/match/scene/realm/scenery/FireSprites";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { seededRandom } from "@/game/domain/core/random";
import { CLEARING, TENTS, type Placed } from "./grounds";
import { FIRE } from "./layout";
import { TENT_POLES, tentCloth } from "./tent";

export const NIGHT = "#0b1430";

/** The clearing: ground, woods, a tent per side (`tints` dyes them) and the fire everyone stands around. */
export function CampGrounds({ tints }: { tints: readonly [string | null, string | null] }) {
  return (
    <>
      <NightSky />
      <Ground />
      {(Object.keys(CLEARING) as PropId[]).map((prop) => (
        <Props key={prop} prop={prop} placed={CLEARING[prop]!} />
      ))}
      {TENTS.map((tent, side) => (
        <Tent key={side} at={tent} tint={tints[side] ?? null} />
      ))}
      <Campfire />
    </>
  );
}

const GROUND_RADIUS = 16;
/** Repeats of the grass photo across the ground. */
const GRASS_REPEAT = 12;

function grass(relief: boolean) {
  const photo = groundPhoto(`/textures/ground/grass${relief ? "-normal" : ""}.webp`, !relief).clone();
  photo.repeat.setScalar(GRASS_REPEAT);
  return photo;
}

function Ground() {
  const colour = useDisposable(useMemo(() => grass(false), []));
  const relief = useDisposable(useMemo(() => grass(true), []));
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[GROUND_RADIUS, 64]} />
      <meshStandardMaterial map={colour} normalMap={relief} roughness={1} color="#b9c4a4" />
    </mesh>
  );
}

function Props({ prop, placed }: { prop: PropId; placed: readonly Placed[] }) {
  const { geometry, material } = useFittedProp(prop);
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const place = new Object3D();
    placed.forEach(({ x, z, turn, size }, index) => {
      place.position.set(x, 0, z);
      place.rotation.y = turn;
      place.scale.setScalar(size);
      place.updateMatrix();
      mesh.current!.setMatrixAt(index, place.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [placed, geometry]);
  return <instancedMesh ref={mesh} args={[geometry, material, placed.length]} castShadow receiveShadow />;
}

const CANVAS_CLOTH = "#b7a583";
const POLE_RADIUS = 0.018;
const UP = new Vector3(0, 1, 0);

/** Each pole as a stretched unit cylinder. */
const POLES = TENT_POLES.map(([from, to]) => {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const along = end.clone().sub(start);
  const length = along.length();
  return new Matrix4().compose(
    start.add(end).divideScalar(2),
    new Quaternion().setFromUnitVectors(UP, along.normalize()),
    new Vector3(1, length, 1),
  );
});

function Tent({ at, tint }: { at: Placed; tint: string | null }) {
  const cloth = useDisposable(useMemo(() => tentCloth(), []));
  const pole = useDisposable(useMemo(() => new CylinderGeometry(POLE_RADIUS, POLE_RADIUS, 1, 8), []));
  const colour = useMemo(() => new Color(CANVAS_CLOTH).lerp(new Color(tint ?? CANVAS_CLOTH), 0.45), [tint]);
  return (
    <group position={[at.x, 0, at.z]} rotation-y={at.turn} scale={at.size}>
      <mesh geometry={cloth} castShadow receiveShadow>
        <meshStandardMaterial color={colour} roughness={0.95} side={DoubleSide} />
      </mesh>
      {POLES.map((matrix, index) => (
        <mesh key={index} geometry={pole} matrix={matrix} matrixAutoUpdate={false} castShadow>
          <meshStandardMaterial color="#6b4a2c" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const FLAMES = [
  { x: FIRE.x, y: 0.1, z: FIRE.z, size: 1.25, seed: 0.31 },
  { x: FIRE.x - 0.13, y: 0.08, z: FIRE.z + 0.06, size: 0.8, seed: 0.72 },
  { x: FIRE.x + 0.14, y: 0.08, z: FIRE.z + 0.04, size: 0.72, seed: 0.11 },
];
const EMBERS: Vec3[] = [[FIRE.x, 0.35, FIRE.z]];
const FIRE_GLOW = 16;

function Campfire() {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (!light.current) return;
    const time = clock.elapsedTime;
    const flicker = 0.07 * Math.sin(time * 9.1) + 0.05 * Math.sin(time * 14.7 + 1) + 0.04 * Math.sin(time * 3.3);
    light.current.intensity = FIRE_GLOW * (0.9 + flicker);
  });
  return (
    <>
      <Fires fires={FLAMES} />
      <Embers fires={EMBERS} />
      <pointLight ref={light} position={[FIRE.x, 0.95, FIRE.z + 0.25]} color="#ff9a4a" intensity={FIRE_GLOW} />
    </>
  );
}

const SKY = { width: 60, height: 24, z: -15 };
const STARS = 170;

/** A painted night behind the woods: one flat picture, as the camera stays nearly still. */
function NightSky() {
  const texture = useDisposable(useMemo(() => paintNight(), []));
  return (
    <mesh position={[0, SKY.height / 2 - 2, SKY.z]}>
      <planeGeometry args={[SKY.width, SKY.height]} />
      <meshBasicMaterial map={texture} fog={false} toneMapped={false} />
    </mesh>
  );
}

function paintNight(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 512;
  const context = canvas.getContext("2d")!;
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#050a1c");
  sky.addColorStop(0.55, "#101d45");
  sky.addColorStop(0.85, "#27386b");
  sky.addColorStop(1, NIGHT);
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const random = seededRandom(97);
  for (let star = 0; star < STARS; star++) {
    context.globalAlpha = 0.25 + random() * 0.7;
    context.fillStyle = random() > 0.8 ? "#ffe9c9" : "#dfe8ff";
    context.beginPath();
    context.arc(random() * canvas.width, random() * canvas.height * 0.85, 0.5 + random() ** 3 * 1.3, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
