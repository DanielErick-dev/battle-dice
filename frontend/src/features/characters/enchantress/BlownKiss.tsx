"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D as Dummy,
  PlaneGeometry,
  Vector3,
  type InstancedMesh,
  type Mesh,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposable, useDisposables } from "../shared/disposal";
import { petalGeometry } from "../shared/petal";
import { handOf, heartOf, type FigureAnchors } from "./anchors";
import { cursedHeartMaterial } from "./cursedHeart";
import { KISS } from "./kissTiming";
import { ritualCircleMaterial } from "./ritualCircle";
import { lipsOf, solidHeart } from "./solidHeart";

const HEART_SIZE = 0.34;
/** Dark petals trailing the heart, then climbing slowly round whoever it caught. */
const PETALS = 12;
const TRAIL_STEP = 0.05;
/** The heart breaking against their chest. */
const SHATTER_SECONDS = 0.7;
/** The rune circle closing on them as the charm takes. */
const SEAL_SECONDS = 1.3;
/** How high the heart's arc rises over the straight line. */
const ARC = 0.6;
/** Over 1 so the bloom catches the runes. */
const CIRCLE = new Color("#e11d48").multiplyScalar(1.6);

/** A kiss to play: who blows it at whom; `key` changes for each new one. */
export interface Kiss {
  key: number;
  from: string;
  to: string;
}

/** Her gesture first, then a heart of blood crystal flies off her lips, shatters on their chest and seals them in runes. */
export function BlownKiss({ kiss, figures }: { kiss: Kiss | null; figures: FigureAnchors }) {
  const heart = useRef<Mesh>(null);
  const circle = useRef<Mesh>(null);
  const petals = useRef<InstancedMesh>(null);
  const started = useRef<{ key: number; at: number | null } | null>(null);
  const scratch = useMemo(() => ({ from: new Vector3(), to: new Vector3(), dummy: new Dummy() }), []);
  const geometries = useMemo(
    () => ({ heart: solidHeart(), plane: new PlaneGeometry(2, 2), petal: petalGeometry() }),
    [],
  );
  useDisposables(geometries);
  const materials = useMemo(() => ({ heart: cursedHeartMaterial(), circle: ritualCircleMaterial(CIRCLE) }), []);
  useDisposables(materials);
  const petalMaterial = useDisposable(
    useMemo(
      () =>
        new MeshStandardMaterial({
          color: "#7f0d26",
          emissive: "#9f1239",
          emissiveIntensity: 0.45,
          roughness: 0.55,
          side: DoubleSide,
        }),
      [],
    ),
  );

  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime;
    if (kiss && started.current?.key !== kiss.key) started.current = { key: kiss.key, at: null };
    const run = started.current;
    if (run && run.at === null) run.at = now;
    const age = run?.at != null ? now - run.at : Infinity;
    const { from, to, dummy } = scratch;
    const flying = (age - KISS.release) / KISS.flight;
    const landed = age - KISS.release - KISS.flight;
    // The heart leaves from her lips as her hand comes off them (it moves with her head until then).
    const lips = kiss ? figures.joints.get(kiss.from)?.lips : null;
    if (kiss && flying <= 0) {
      if (lips) lipsOf(from, lips.head, lips.figure);
      else handOf(from, figures, kiss.from);
    }
    if (kiss) heartOf(to, figures, kiss.to, from);

    if (heart.current) {
      heart.current.visible = flying > 0 && landed < SHATTER_SECONDS;
      if (heart.current.visible) {
        const along = Math.min(1, flying);
        alongArc(heart.current.position, from, to, along);
        heart.current.quaternion.copy(camera.quaternion);
        heart.current.rotateY(along * Math.PI * 2);
        heart.current.scale.setScalar(HEART_SIZE * Math.min(1, flying * 6));
        uniform(materials.heart, "uBeat").value = 0.5 + 0.5 * Math.sin(now * 9);
        uniform(materials.heart, "uCracks").value = along ** 2;
        uniform(materials.heart, "uBurst").value = Math.max(0, landed / SHATTER_SECONDS);
      }
    }

    // Round the heart as it flies, then closing on their chest until it's gone inside them.
    if (circle.current) {
      const sealing = Math.max(0, landed / SEAL_SECONDS);
      circle.current.visible = flying > 0 && sealing < 1;
      if (circle.current.visible) {
        alongArc(circle.current.position, from, to, Math.min(1, flying));
        circle.current.quaternion.copy(camera.quaternion);
        circle.current.scale.setScalar(sealing > 0 ? 1.1 * (1 - sealing ** 2) : HEART_SIZE * 1.2);
        uniform(materials.circle, "uTime").value = now * 2.5;
        uniform(materials.circle, "uStrength").value = sealing > 0 ? 1 - sealing ** 3 : 0.7 * Math.min(1, flying * 6);
      }
    }

    const instances = petals.current;
    if (!instances) return;
    const rising = landed / KISS.burst;
    instances.visible = flying > 0 && rising < 1;
    if (!instances.visible) return;
    for (let index = 0; index < PETALS; index++) {
      const angle = index * 2.399 + now * 1.1;
      const behind = flying - (index + 1) * TRAIL_STEP;
      if (behind < 1) {
        alongArc(dummy.position, from, to, Math.max(0, behind));
        dummy.position.setX(dummy.position.x + Math.cos(angle) * 0.09);
        dummy.position.setY(dummy.position.y + Math.sin(angle) * 0.09);
        dummy.scale.setScalar(behind > 0 ? 0.1 : 0);
      } else {
        const climb = (rising * 1.1 + index / PETALS) % 1;
        dummy.position.set(to.x + Math.cos(angle) * 0.55, to.y - 0.7 + climb * 1.5, to.z + Math.sin(angle) * 0.55);
        dummy.scale.setScalar(0.11 * Math.sin(Math.PI * climb) * (1 - rising ** 3));
      }
      dummy.rotation.set(now * 1.6 + index, angle, now + index * 0.7);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={circle} geometry={geometries.plane} material={materials.circle} visible={false} />
      <mesh ref={heart} geometry={geometries.heart} material={materials.heart} visible={false} frustumCulled={false} />
      <instancedMesh
        ref={petals}
        args={[geometries.petal, petalMaterial, PETALS]}
        visible={false}
        frustumCulled={false}
      />
    </>
  );
}

/** A point `t` of the way along the heart's arc from `from` to `to`. */
function alongArc(out: Vector3, from: Vector3, to: Vector3, t: number): void {
  out.lerpVectors(from, to, t).setY(out.y + Math.sin(Math.PI * t) * ARC);
}
