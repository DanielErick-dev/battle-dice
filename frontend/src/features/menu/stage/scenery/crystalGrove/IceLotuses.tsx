"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Euler, Matrix4, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type InstancedMesh } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { flashAt, openAt } from "./blooming";
import { iceMaterial } from "../kit/ice";
import { lotuses } from "./layout";

/** A lotus's petals from the outside in: how many, how long, and how far each lies back once open (radians from upright). */
const RINGS = [
  { petals: 8, long: 1, open: 1.28 },
  { petals: 7, long: 0.86, open: 0.86 },
  { petals: 5, long: 0.66, open: 0.42 },
] as const;
/** How far a petal lies back in the bud. */
const SHUT = 0.05;

const matrix = new Matrix4();
const turn = new Quaternion();
const lean = new Euler(0, 0, 0, "YXZ");
const [place, size] = [new Vector3(), new Vector3()];

/** Lotuses of ice on the lake, buds until the ring her wand draws passes over them. */
export function IceLotuses({ count, struck }: { count: number; struck: Struck }) {
  const lotus = useMemo(
    () => ({ petal: petalGeometry(), ice: iceMaterial("0.01, 0.09, 0.3", "0.3, 0.68, 1.0", 0.1) }),
    [],
  );
  useDisposables(lotus);
  const petals = useMemo(
    () =>
      lotuses(count).flatMap((flower) =>
        RINGS.flatMap(({ petals, long, open }, ring) =>
          Array.from({ length: petals }, (_, index) => ({
            flower,
            long,
            open,
            round: ((index + ring / 2) / petals) * Math.PI * 2 + flower.turn * 40,
          })),
        ),
      ),
    [count],
  );
  const bed = useRef<InstancedMesh>(null);
  useFrame(({ clock }) => {
    const mesh = bed.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const since = struck();
    uniform(lotus.ice, "uTime").value = t;
    uniform(lotus.ice, "uFlash").value = flashAt(since);
    petals.forEach(({ flower, long, open, round }, index) => {
      const opened = openAt(t, since, flower.turn);
      turn.setFromEuler(lean.set(SHUT + (open - SHUT) * opened, round, 0));
      const tall = flower.size * long * (0.55 + 0.45 * opened);
      size.set(tall * (0.6 + 0.4 * opened), tall, tall);
      matrix.compose(place.set(flower.x, 0.005, flower.z), turn, size);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={bed} args={[lotus.petal, lotus.ice, petals.length]} frustumCulled={false} />;
}

/** One petal standing on its foot, a unit tall: widest past its middle, pointed, cupped inwards. */
function petalGeometry(): BufferGeometry {
  const petal = new PlaneGeometry(1, 1, 6, 10).translate(0, 0.5, 0);
  const at = petal.getAttribute("position");
  for (let index = 0; index < at.count; index++) {
    const [across, up] = [at.getX(index), at.getY(index)];
    const wide = 0.52 * Math.sin(Math.PI * Math.min(1, up * 0.9 + 0.1) ** 1.25) + 0.16 * (1 - up);
    at.setX(index, across * wide);
    // Its sides curl up and its tip bends back out.
    at.setZ(index, -0.35 * (across * wide * 2) ** 2 - 0.16 * Math.sin(up * Math.PI) + 0.1 * up * up);
  }
  petal.computeVertexNormals();
  return petal;
}
