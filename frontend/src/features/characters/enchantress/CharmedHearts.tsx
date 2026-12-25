"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, MeshStandardMaterial, Object3D as Dummy, Vector3, type InstancedMesh } from "three";
import { useDisposable } from "../shared/disposal";
import { petalGeometry } from "../shared/petal";
import { heartOf, type FigureAnchors } from "./anchors";

/** Petals per charmed one at a time, and how many charmed are drawn. */
const DRIFTERS = 3;
const MAX_CHARMED = 8;
const RISE = 1.4;

/** Dark petals drifting up off each charmed one's chest now and then, all of them drawn together. */
export function CharmedHearts({ charmed, figures }: { charmed: readonly string[]; figures: FigureAnchors }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Dummy(), []);
  const chest = useMemo(() => new Vector3(), []);
  const geometry = useDisposable(useMemo(() => petalGeometry(), []));
  const material = useDisposable(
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
  const shown = useMemo(() => charmed.slice(0, MAX_CHARMED), [charmed]);

  useFrame(({ clock, camera }) => {
    const instances = mesh.current;
    if (!instances) return;
    const time = clock.elapsedTime;
    let slot = 0;
    for (const id of shown) {
      // Straight up from the chest: there's no other end to face.
      heartOf(chest, figures, id, camera.position);
      for (let drift = 0; drift < DRIFTERS; drift++, slot++) {
        const t = (time * 0.35 + drift / DRIFTERS + slot * 0.137) % 1;
        dummy.position.set(
          chest.x + Math.sin(time * 1.7 + slot) * 0.25,
          chest.y + t * RISE,
          chest.z + Math.cos(time * 1.3 + slot) * 0.25,
        );
        dummy.rotation.set(time * 1.2 + slot, slot * 2.4, time * 0.8 + slot);
        dummy.scale.setScalar(0.11 * Math.sin(Math.PI * t));
        dummy.updateMatrix();
        instances.setMatrixAt(slot, dummy.matrix);
      }
    }
    instances.count = slot;
    instances.instanceMatrix.needsUpdate = true;
  });

  if (shown.length === 0) return null;
  return <instancedMesh ref={mesh} args={[geometry, material, MAX_CHARMED * DRIFTERS]} frustumCulled={false} />;
}
