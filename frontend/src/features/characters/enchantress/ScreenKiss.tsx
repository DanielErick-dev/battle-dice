"use client";

import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D as Dummy,
  PlaneGeometry,
  Vector3,
  type InstancedMesh,
  type Mesh,
  type Object3D,
  type PointLight,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useBone } from "../core/bones";
import { useDisposable, useDisposables } from "../shared/disposal";
import { petalGeometry } from "../shared/petal";
import { cursedHeartMaterial } from "./cursedHeart";
import { approach, beatingSize, cracking, SCREEN_KISS, SCREEN_KISS_LANDS } from "./kissToScreen";
import { ritualCircleMaterial } from "./ritualCircle";
import { lipsOf, solidHeart } from "./solidHeart";

/** The heart's size leaving her lips and up against the screen (world units). */
const SIZE = { lips: 0.09, screen: 0.4 };
/** How far in front of the camera it breaks. */
const SCREEN_GAP = 1.15;
/** How far it strays from the straight line, sideways and up. */
const SWAY = 0.16;
const LIGHT_OUT = 0.22;
/** A few dark petals circling it on the way, let go when it breaks. */
const PETALS = 9;
const CIRCLE = new Color("#e11d48").multiplyScalar(1.3);

/** A heart of blood crystal leaves her lips in a rune circle, lovely until it nears you, cracks open and shatters. */
export function ScreenKiss({ figure, kissedAt }: { figure: Object3D; kissedAt: RefObject<number | null> }) {
  const scene = useThree((state) => state.scene);
  // In the scene, not on her: once blown it's free of her head and of the turntable.
  return createPortal(<Flight figure={figure} kissedAt={kissedAt} />, scene);
}

function Flight({ figure, kissedAt }: { figure: Object3D; kissedAt: RefObject<number | null> }) {
  const head = useBone(figure, "Head");
  const heart = useRef<Mesh>(null);
  const circle = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const petals = useRef<InstancedMesh>(null);
  const geometries = useMemo(
    () => ({ heart: solidHeart(), plane: new PlaneGeometry(2, 2), petal: petalGeometry() }),
    [],
  );
  useDisposables(geometries);
  const materials = useMemo(
    () => ({
      heart: cursedHeartMaterial(),
      circle: ritualCircleMaterial(CIRCLE),
    }),
    [],
  );
  useDisposables(materials);
  const petalMaterial = useDisposable(
    useMemo(
      () =>
        new MeshStandardMaterial({
          color: "#5c0719",
          emissive: "#7f0d26",
          emissiveIntensity: 0.3,
          roughness: 0.55,
          side: DoubleSide,
        }),
      [],
    ),
  );
  const scratch = useMemo(
    () => ({
      lips: new Vector3(),
      end: new Vector3(),
      ahead: new Vector3(),
      side: new Vector3(),
      up: new Vector3(),
      at: new Vector3(),
      dummy: new Dummy(),
    }),
    [],
  );

  useFrame(({ camera }) => {
    const age = kissedAt.current === null ? -1 : performance.now() / 1000 - kissedAt.current;
    const { lips, end, ahead, side, up, at, dummy } = scratch;
    const landed = (age - SCREEN_KISS_LANDS) / SCREEN_KISS.burst;
    const shown = age >= 0 && landed < 1;
    if (heart.current) heart.current.visible = shown;
    if (circle.current) circle.current.visible = shown;
    if (petals.current) petals.current.visible = shown;
    // Always in the scene, dark: a light coming and going would recompile every material.
    if (light.current && !shown) light.current.intensity = 0;
    if (!shown || !heart.current || !circle.current || !light.current || !petals.current) return;

    // It hangs on her lips as she moves, and is on its own once it sets off.
    if (head && age <= SCREEN_KISS.swell) lipsOf(lips, head, figure);
    camera.getWorldDirection(ahead);
    end.copy(camera.position).addScaledVector(ahead, SCREEN_GAP);
    side.set(1, 0, 0).applyQuaternion(camera.quaternion);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);

    const way = approach(age);
    const stray = Math.sin(Math.PI * way) * SWAY;
    at.lerpVectors(lips, end, way)
      .addScaledVector(side, Math.sin((age - SCREEN_KISS.swell) * 2.2) * stray)
      .addScaledVector(up, stray * 0.7);
    const breaking = Math.max(0, landed);
    const beat = beatingSize(age);
    const size = (SIZE.lips + (SIZE.screen - SIZE.lips) * way) * (breaking > 0 ? 1 : beat);
    const throb = Math.max(0, (beat - 1) / 0.14);

    const node = heart.current;
    node.position.copy(at);
    node.quaternion.copy(camera.quaternion);
    // One slow turn on the way, facing you again as it arrives.
    node.rotateY((1 - (1 - way) ** 2) * Math.PI * 2);
    node.scale.setScalar(size);
    uniform(materials.heart, "uBeat").value = throb;
    uniform(materials.heart, "uCracks").value = cracking(age);
    uniform(materials.heart, "uBurst").value = breaking;

    const ring = circle.current;
    ring.position.copy(at).addScaledVector(ahead, size * 0.35);
    ring.quaternion.copy(camera.quaternion);
    ring.scale.setScalar(size * (1.15 + 1.1 * (1 - (1 - breaking) ** 3)));
    uniform(materials.circle, "uTime").value = age * 2;
    uniform(materials.circle, "uStrength").value =
      Math.min(1, age / SCREEN_KISS.swell) * (0.55 + 0.3 * throb) * (1 - breaking) ** 2;

    // Out towards the camera: at her lips it would be inside her face.
    light.current.position.copy(at).addScaledVector(ahead, -LIGHT_OUT);
    light.current.intensity = breaking > 0 ? 3 * Math.max(0, 1 - breaking * 3) : 0.7 + 0.9 * throb;

    for (let index = 0; index < PETALS; index++) {
      const angle = index * 2.399 + age * 1.3;
      const radius = size * (0.75 + (index % 3) * 0.16 + breaking * 1.4);
      dummy.position
        .copy(at)
        .addScaledVector(side, Math.cos(angle) * radius)
        .addScaledVector(up, Math.sin(angle) * radius * 0.8 - breaking * breaking * 0.35)
        .addScaledVector(ahead, Math.sin(angle * 0.7 + index) * size * 0.35);
      dummy.rotation.set(age * 1.4 + index, angle, age * 0.9 + index * 0.7);
      dummy.scale.setScalar(size * 0.17 * (1 - breaking ** 2));
      dummy.updateMatrix();
      petals.current.setMatrixAt(index, dummy.matrix);
    }
    petals.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={circle} geometry={geometries.plane} material={materials.circle} visible={false} />
      <mesh ref={heart} geometry={geometries.heart} material={materials.heart} visible={false} frustumCulled={false} />
      <pointLight ref={light} color="#e11d48" intensity={0} distance={3} decay={1.6} />
      <instancedMesh
        ref={petals}
        args={[geometries.petal, petalMaterial, PETALS]}
        visible={false}
        frustumCulled={false}
      />
    </>
  );
}
