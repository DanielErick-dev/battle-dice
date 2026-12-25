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
import type { FigureAnchors } from "./anchors";
import { ritualCircleMaterial } from "./ritualCircle";

/** The circle on the ground round her, in world units, and the petals spiralling up it. */
const RADIUS = 2.4;
const PETALS = 40;
const PETAL_RISE = 3.6;
/** Over 1 so the bloom catches the runes. */
const CRIMSON = new Color("#e11d48").multiplyScalar(1.6);
const GOLD = new Color("#fbbf24").multiplyScalar(1.6);
const PETAL_RED = new Color("#be123c");
const PETAL_GOLD = new Color("#f59e0b");

/** Through her Ball (gold in the Grand Ball): a rune circle turns under `dancer`, petals spiral up round it. */
export function BallCircle({
  dancer,
  grand,
  figures,
}: {
  dancer: string | null;
  grand: boolean;
  figures: FigureAnchors;
}) {
  const circle = useRef<Mesh>(null);
  const petals = useRef<InstancedMesh>(null);
  const strength = useRef(0);
  const at = useMemo(() => new Vector3(), []);
  const dummy = useMemo(() => new Dummy(), []);
  const plane = useDisposable(useMemo(() => new PlaneGeometry(RADIUS * 2, RADIUS * 2), []));
  const petal = useDisposable(useMemo(() => petalGeometry(), []));
  const materials = useMemo(
    () => ({
      circle: ritualCircleMaterial(CRIMSON),
      // Lit like real petals, with a little glow of their own from the spell.
      petal: new MeshStandardMaterial({
        color: PETAL_RED,
        emissive: PETAL_RED,
        emissiveIntensity: 0.35,
        roughness: 0.55,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    }),
    [],
  );
  useDisposables(materials);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    strength.current += ((dancer ? 1 : 0) - strength.current) * Math.min(1, delta * 3);
    const shown = strength.current > 0.01;
    const live = dancer ? figures.positions.get(dancer) : undefined;
    if (live) at.copy(live);
    if (circle.current) {
      circle.current.visible = shown;
      circle.current.position.set(at.x, at.y + 0.04, at.z);
      uniform(materials.circle, "uTime").value = time;
      uniform(materials.circle, "uStrength").value = strength.current;
      (uniform(materials.circle, "uColor").value as Color).copy(grand ? GOLD : CRIMSON);
    }
    const instances = petals.current;
    if (!instances) return;
    instances.visible = shown;
    if (!shown) return;
    tintPetals(materials.petal, grand ? PETAL_GOLD : PETAL_RED, strength.current * 0.9);
    for (let index = 0; index < PETALS; index++) {
      // Each petal climbs its own turn of the spiral, then starts again at the bottom.
      const climb = (time * 0.22 + index / PETALS) % 1;
      const angle = index * 2.399 + time * 0.9 + climb * 4;
      const radius = RADIUS * (0.95 - climb * 0.45);
      dummy.position.set(
        at.x + Math.cos(angle) * radius,
        at.y + 0.15 + climb * PETAL_RISE,
        at.z + Math.sin(angle) * radius,
      );
      dummy.rotation.set(time * 2 + index, angle, time * 1.3 + index * 0.7);
      dummy.scale.setScalar(0.16 * Math.sin(Math.PI * climb));
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={circle} geometry={plane} material={materials.circle} rotation-x={-Math.PI / 2} visible={false} />
      <instancedMesh ref={petals} args={[petal, materials.petal, PETALS]} visible={false} frustumCulled={false} />
    </>
  );
}

function tintPetals(material: MeshStandardMaterial, tint: Color, opacity: number): void {
  material.color.copy(tint);
  material.emissive.copy(tint);
  material.opacity = opacity;
}
