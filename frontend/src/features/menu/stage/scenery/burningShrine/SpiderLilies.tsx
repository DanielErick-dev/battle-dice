"use client";

import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshStandardMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Scattered } from "../kit/Scattered";
import { WATER } from "./layout";

/** Red spider lilies round the water, the flowers of the dead: thickest behind her, sparse in front. */
export function SpiderLilies({ count }: { count: number }) {
  const parts = useMemo(
    () => ({
      lily: spiderLily(),
      red: new MeshStandardMaterial({
        vertexColors: true,
        side: DoubleSide,
        roughness: 0.6,
        emissive: "#ff1408",
        emissiveIntensity: 0.07,
      }),
    }),
    [],
  );
  useDisposables(parts);
  const lilies = useMemo(() => {
    const random = seededRandom(61);
    return Array.from({ length: count }, (_, index) => {
      // Clumps, by drawing each angle towards one of a few.
      const clump = (Math.round(random() * 13) / 13) * Math.PI * 2;
      const turn = clump + (random() - 0.5) * 0.42;
      const front = Math.max(0, Math.sin(turn));
      const reach = WATER.radius - 0.03 - random() * 0.17;
      return {
        x: Math.cos(turn) * reach,
        z: Math.sin(turn) * reach,
        size: (0.2 + random() * 0.12) * (1 - 0.42 * front),
        turn: random() * Math.PI * 2,
        tilt: (random() - 0.5) * 0.3,
        lean: (random() - 0.5) * 0.3,
        sway: 0.05,
        phase: index * 1.7,
      };
    });
  }, [count]);
  return <Scattered geometry={parts.lily} material={parts.red} things={lilies} />;
}

/** One lily a unit tall: a bare stalk, six narrow petals curled right back, and long stamens arching up past them. */
function spiderLily(): BufferGeometry {
  const [positions, colours, index]: [number[], number[], number[]] = [[], [], []];
  const [stalk, deep, red, pale] = ["#3c4a1c", "#6a0508", "#e0140f", "#ffb09a"].map((code) => new Color(code));
  /** A ribbon through points given as (out, up), `wide(t)` across, turned `turn` round the stalk. */
  const ribbon = (
    turn: number,
    path: (t: number) => [number, number],
    wide: (t: number) => number,
    shade: (t: number) => Color,
    steps: number,
  ) => {
    const first = positions.length / 3;
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const [out, up] = path(t);
      for (const side of [-1, 1]) {
        const across = side * wide(t);
        positions.push(
          Math.cos(turn) * out - Math.sin(turn) * across,
          up,
          Math.sin(turn) * out + Math.cos(turn) * across,
        );
        const tone = shade(t);
        colours.push(tone.r, tone.g, tone.b);
      }
      if (step === steps) continue;
      const low = first + step * 2;
      index.push(low, low + 1, low + 2, low + 2, low + 1, low + 3);
    }
  };
  const top = 0.74;
  for (const turn of [0, Math.PI / 2])
    ribbon(
      turn,
      (t) => [0, t * top],
      () => 0.013,
      () => stalk!,
      2,
    );
  // Five florets facing out, each with its own petals and stamens.
  for (let floret = 0; floret < 5; floret++) {
    const facing = (floret / 5) * Math.PI * 2;
    for (let petal = 0; petal < 5; petal++) {
      const turn = facing + (petal - 2) * 0.3;
      const lift = 0.13 + 0.05 * (petal % 2);
      // Out, up, and back over on itself.
      ribbon(
        turn,
        (t) => [0.02 + 0.2 * Math.sin(t * 2.5), top + lift * Math.sin(t * 3.6) - 0.05 * t * t],
        (t) => 0.021 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) + 0.002,
        (t) => deep!.clone().lerp(red!, Math.min(1, 0.25 + t * 1.3)),
        8,
      );
    }
    for (let stamen = 0; stamen < 4; stamen++) {
      const turn = facing + (stamen - 1.5) * 0.24;
      ribbon(
        turn,
        (t) => [0.02 + 0.36 * t, top + 0.03 + 0.05 * t + 0.26 * t * t],
        (t) => (t > 0.9 ? 0.0095 : 0.0035),
        (t) => (t > 0.9 ? pale! : red!),
        8,
      );
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
