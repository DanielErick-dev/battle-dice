"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  MeshBasicMaterial,
  Object3D as Dummy,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
} from "three";
import { useDisposable } from "../shared/disposal";
import { handOf, heartOf, type FigureAnchors } from "./anchors";

const BEADS = 14;
const STREAM_SECONDS = 1.4;
const ARC = 0.8;

/** A Borrowed Heart to play: energy from `from` to her (`to`); `key` changes for each new one. */
export interface Borrowing {
  key: number;
  from: string;
  to: string;
}

/** The energy runs off the charmed one's heart into her hand as a stream of glowing beads. */
export function BorrowedHeart({ borrowing, figures }: { borrowing: Borrowing | null; figures: FigureAnchors }) {
  const mesh = useRef<InstancedMesh>(null);
  const started = useRef<{ key: number; at: number | null } | null>(null);
  const scratch = useMemo(() => ({ from: new Vector3(), to: new Vector3(), dummy: new Dummy() }), []);
  const geometry = useDisposable(useMemo(() => new SphereGeometry(1, 10, 8), []));
  const material = useDisposable(
    useMemo(
      () =>
        new MeshBasicMaterial({
          color: new Color("#e11d48").multiplyScalar(2.2),
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          toneMapped: false,
        }),
      [],
    ),
  );

  useFrame(({ clock }) => {
    const instances = mesh.current;
    if (!instances) return;
    if (borrowing && started.current?.key !== borrowing.key) started.current = { key: borrowing.key, at: null };
    const run = started.current;
    if (run && run.at === null) run.at = clock.elapsedTime;
    const t = run?.at != null ? (clock.elapsedTime - run.at) / STREAM_SECONDS : Infinity;
    instances.visible = Boolean(borrowing) && t < 1.3;
    if (!instances.visible || !borrowing) return;
    const { from, to, dummy } = scratch;
    handOf(to, figures, borrowing.to);
    heartOf(from, figures, borrowing.from, to);
    for (let index = 0; index < BEADS; index++) {
      const along = Math.max(0, Math.min(1, t * 1.3 - index * 0.05));
      const shown = along > 0 && along < 1;
      dummy.position
        .lerpVectors(from, to, along)
        .setY(from.y + (to.y - from.y) * along + Math.sin(Math.PI * along) * ARC);
      dummy.scale.setScalar(shown ? 0.07 * (1 - index / BEADS) + 0.03 : 0);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, BEADS]} visible={false} frustumCulled={false} />;
}
