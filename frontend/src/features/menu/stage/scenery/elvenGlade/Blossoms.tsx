"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D,
  type InstancedMesh,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { scatterAround } from "../kit/geometry";
import type { Struck } from "../kit/struck";
import { DAIS } from "./layout";
import { bloomAt } from "./waking";

const PETALS = 6;

/** White starflowers that spring open round her in a wave, where the arrows of light come down. */
export function Blossoms({ count, struck }: { count: number; struck: Struck }) {
  const mesh = useRef<InstancedMesh>(null);
  const { flower, petal, flowers, dummy } = useMemo(() => {
    const random = seededRandom(97);
    return {
      flower: starflower(),
      petal: new MeshStandardMaterial({
        vertexColors: true,
        side: DoubleSide,
        roughness: 0.6,
        emissive: "#dfffc2",
        emissiveIntensity: 0.16,
      }),
      flowers: scatterAround(random, count, 0.36, DAIS.radius - 0.06).map(([x, z]) => ({
        x,
        z,
        size: 0.085 + random() * 0.06,
        turn: random() * Math.PI * 2,
        lean: (random() - 0.5) * 0.5,
        phase: random() * 9,
      })),
      dummy: new Object3D(),
    };
  }, [count]);
  useDisposables(flower);
  useDisposables(petal);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const since = struck();
    mesh.current.visible = since !== null;
    flowers.forEach(({ x, z, size, turn, lean, phase }, index) => {
      const open = bloomAt(since, Math.hypot(x, z) / DAIS.radius);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(lean + 0.05 * Math.sin(clock.elapsedTime * 1.3 + phase), turn, lean * 0.6);
      dummy.scale.set(size * open, size * (0.3 + 0.7 * open) * Math.min(1, open * 3), size * open);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[flower, petal, flowers.length]} frustumCulled={false} />;
}

/** A flower one unit across on its stalk, two leaves at the foot. */
function starflower(): BufferGeometry {
  const [positions, colours, index]: [number[], number[], number[]] = [[], [], []];
  const [stalk, leaf, throat, white, gold] = ["#3f6b1c", "#4f8a24", "#d6ec8e", "#fbfff2", "#ffc83c"].map(
    (code) => new Color(code),
  );
  const point = (x: number, y: number, z: number, colour: Color) => {
    positions.push(x, y, z);
    colours.push(colour.r, colour.g, colour.b);
    return positions.length / 3 - 1;
  };
  const top = 1.05;
  for (const turn of [0, Math.PI / 2]) {
    const [x, z] = [Math.cos(turn) * 0.03, Math.sin(turn) * 0.03];
    const corners = [
      point(-x, 0, -z, stalk!),
      point(x, 0, z, stalk!),
      point(-x, top, -z, stalk!),
      point(x, top, z, stalk!),
    ];
    index.push(corners[0]!, corners[1]!, corners[2]!, corners[2]!, corners[1]!, corners[3]!);
  }
  /** A petal or leaf from `root` out at `turn`: wide in the middle, its tip at (`out`, `rise`). */
  const blade = (turn: number, root: number, out: number, rise: number, wide: number, from: Color, to: Color) => {
    const at = (reach: number, y: number, across: number, colour: Color) =>
      point(
        Math.cos(turn) * reach - Math.sin(turn) * across,
        y,
        Math.sin(turn) * reach + Math.cos(turn) * across,
        colour,
      );
    const foot = at(0.03, root, 0, from);
    const left = at(out * 0.55, root + rise * 0.8, -wide, to);
    const rib = at(out * 0.55, root + rise * 0.55, 0, from.clone().lerp(to, 0.7));
    const right = at(out * 0.55, root + rise * 0.8, wide, to);
    const tip = at(out, root + rise, 0, to);
    index.push(foot, rib, left, foot, right, rib, left, rib, tip, rib, right, tip);
  };
  for (let petal = 0; petal < PETALS; petal++) {
    blade((petal / PETALS) * Math.PI * 2, top, 0.5, 0.2, 0.15, throat!, white!);
    blade(((petal + 0.5) / PETALS) * Math.PI * 2, top + 0.02, 0.32, 0.26, 0.09, throat!, white!);
    blade(((petal + 0.25) / PETALS) * Math.PI * 2, top + 0.03, 0.1, 0.16, 0.025, gold!, gold!);
  }
  blade(0.4, 0.05, 0.62, 0.34, 0.1, stalk!, leaf!);
  blade(3.3, 0.05, 0.55, 0.28, 0.09, stalk!, leaf!);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
