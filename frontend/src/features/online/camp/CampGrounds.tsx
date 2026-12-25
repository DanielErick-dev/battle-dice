"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  type MeshStandardMaterial,
  Object3D,
  type PointLight,
  Quaternion,
  Vector3,
} from "three";
import { type PropId, useFittedProp } from "@/features/characters/core/props";
import { useDisposable } from "@/features/characters/shared/disposal";
import { GrassTufts } from "@/features/match/scene/environment/island/GrassTufts";
import { ChimneySmoke } from "@/features/match/scene/environment/shared/ChimneySmoke";
import { WindDriver } from "@/features/match/scene/environment/shared/wind";
import { Embers } from "@/features/match/scene/environment/shared/Embers";
import { Fires } from "@/features/match/scene/realm/scenery/FireSprites";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { CampGround } from "./CampGround";
import { CLEARING, LOGS, MEADOW, TALL_GRASS, TENTS, TURF, type Placed } from "./grounds";
import { FIRE } from "./layout";
import { NightSky } from "./NightSky";
import { Turf } from "./Turf";
import { canvasCloth } from "./canvasCloth";
import { fallenLog, LOG_LIFT } from "./log";
import { TENT_POLES, TENT_ROPES, tentCloth } from "./tent";

/** The clearing: ground, woods, a tent per side (`tints` dyes them) and the fire everyone stands around. */
export function CampGrounds({
  tints,
  shadows,
}: {
  tints: readonly [string | null, string | null];
  /** The fire throws shadows too (high quality). */
  shadows: boolean;
}) {
  return (
    <>
      <NightSky />
      <CampGround />
      <WindDriver />
      <Turf sods={TURF} />
      <GrassTufts tufts={MEADOW} edges={TALL_GRASS} />
      {(Object.keys(CLEARING) as PropId[]).map((prop) => (
        <Props key={prop} prop={prop} placed={CLEARING[prop]!} />
      ))}
      {TENTS.map((tent, side) => (
        <Tent key={side} at={tent} tint={tints[side] ?? null} />
      ))}
      <Logs />
      <Campfire shadows={shadows} />
    </>
  );
}

/** The woods are colder and darker by night than the island's sunny ones. */
const TINTS: Readonly<Partial<Record<PropId, string>>> = {
  islandPine: "#8ea9b8",
  islandShrub: "#8fa08c",
  islandMossyRocks: "#a9aeb0",
};

/** The fire lights the scene from inside its logs, and the woods stand too far back for their shadows to show. */
const UNSHADED: ReadonlySet<PropId> = new Set(["campfire", "islandPine"]);

function tinted(material: MeshStandardMaterial, tint = "#ffffff"): MeshStandardMaterial {
  const copy = material.clone();
  copy.color.multiply(new Color(tint));
  copy.roughness = 1;
  return copy;
}

function Props({ prop, placed }: { prop: PropId; placed: readonly Placed[] }) {
  const { geometry, material: own } = useFittedProp(prop);
  const material = useDisposable(useMemo(() => tinted(own, TINTS[prop]), [own, prop]));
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
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, placed.length]}
      castShadow={!UNSHADED.has(prop)}
      receiveShadow
    />
  );
}

const CANVAS_CLOTH = "#b7a583";
const POLE_RADIUS = 0.018;
const ROPE_RADIUS = 0.004;
const UP = new Vector3(0, 1, 0);

/** Each pole as a stretched unit cylinder. */
const stretched = ([from, to]: (typeof TENT_POLES)[number]) => {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const along = end.clone().sub(start);
  const length = along.length();
  return new Matrix4().compose(
    start.add(end).divideScalar(2),
    new Quaternion().setFromUnitVectors(UP, along.normalize()),
    new Vector3(1, length, 1),
  );
};
const POLES = TENT_POLES.map(stretched);
const ROPES = TENT_ROPES.map(stretched);

function Tent({ at, tint }: { at: Placed; tint: string | null }) {
  const cloth = useDisposable(useMemo(() => tentCloth(), []));
  const pole = useDisposable(useMemo(() => new CylinderGeometry(POLE_RADIUS, POLE_RADIUS, 1, 8), []));
  const rope = useDisposable(useMemo(() => new CylinderGeometry(ROPE_RADIUS, ROPE_RADIUS, 1, 5), []));
  const canvas = useDisposable(useMemo(() => canvasCloth(), []));
  const colour = useMemo(() => new Color(CANVAS_CLOTH).lerp(new Color(tint ?? CANVAS_CLOTH), 0.34), [tint]);
  return (
    <group position={[at.x, 0, at.z]} rotation-y={at.turn} scale={at.size}>
      <mesh geometry={cloth} castShadow receiveShadow>
        <primitive object={canvas} attach="material" color={colour} />
      </mesh>
      {POLES.map((matrix, index) => (
        <mesh key={index} geometry={pole} matrix={matrix} matrixAutoUpdate={false} castShadow>
          <meshStandardMaterial color="#6b4a2c" roughness={0.9} />
        </mesh>
      ))}
      {ROPES.map((matrix, index) => (
        <mesh key={index} geometry={rope} matrix={matrix} matrixAutoUpdate={false}>
          <meshStandardMaterial color="#a8936c" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Logs() {
  const bark = useDisposable(useMemo(() => fallenLog(), []));
  return LOGS.map(({ x, z, turn, size }) => (
    <mesh
      key={x}
      geometry={bark}
      position={[x, LOG_LIFT * size, z]}
      rotation-y={turn}
      scale={size}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  ));
}

const FLAMES = [
  { x: FIRE.x, y: 0.1, z: FIRE.z, size: 1.25, seed: 0.31 },
  { x: FIRE.x - 0.13, y: 0.08, z: FIRE.z + 0.06, size: 0.8, seed: 0.72 },
  { x: FIRE.x + 0.14, y: 0.08, z: FIRE.z + 0.04, size: 0.72, seed: 0.11 },
];
const EMBERS: Vec3[] = [[FIRE.x, 0.35, FIRE.z]];
const SMOKE: Vec3[] = [[FIRE.x, 1.05, FIRE.z - 0.05]];
const FIRE_GLOW = 16;

function Campfire({ shadows }: { shadows: boolean }) {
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
      <ChimneySmoke chimneys={SMOKE} />
      <pointLight
        ref={light}
        position={[FIRE.x, 0.95, FIRE.z + 0.25]}
        color="#ff9a4a"
        intensity={FIRE_GLOW}
        castShadow={shadows}
        shadow-mapSize={[512, 512]}
        shadow-camera-near={0.3}
        shadow-camera-far={6}
        shadow-bias={-0.004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
    </>
  );
}
