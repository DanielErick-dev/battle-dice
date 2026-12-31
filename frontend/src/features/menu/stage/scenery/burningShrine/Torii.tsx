"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type PointLight,
} from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { flicker, wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined, turned } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { TORII } from "./layout";

/** Vermilion lacquer gone dull and flaking, its cap and feet blackened. */
const TIMBER = {
  vermilion: {
    color: "#6e120b",
    roughness: 0.42,
    metalness: 0.05,
    wear: { grime: "#1d0b08", covered: 0.32, patch: 0.2, grain: 0.025, depth: 0.045, scratched: 0.6, mirrors: 0.45 },
  },
  black: {
    color: "#17131a",
    roughness: 0.36,
    metalness: 0.2,
    wear: { grime: "#3a322d", covered: 0.24, patch: 0.14, grain: 0.02, depth: 0.05, scratched: 0.6, mirrors: 0.6 },
  },
};

const LANTERNS = [-0.66, 0.66];
const STREAMERS = [-0.45, -0.22, 0.22, 0.45];
/** How far the straw rope sags between the posts. */
const SAG = 0.13;

/** The torii behind her, a straw rope and its paper streamers across it, lanterns that gutter as the eye opens. */
export function Torii({ struck }: { struck: Struck }) {
  const shapes = useMemo(() => toriiShapes(), []);
  useDisposables(shapes);
  const { vermilion, black } = useWorn(TIMBER);
  const materials = useMemo(
    () => ({
      straw: new MeshStandardMaterial({ color: "#a88f5c", roughness: 1 }),
      paper: new MeshStandardMaterial({ color: "#ddd6c8", roughness: 0.9, side: DoubleSide }),
      lit: new MeshStandardMaterial({ color: "#8c1408", emissive: "#ff3a12", emissiveIntensity: 0.9, roughness: 0.8 }),
    }),
    [],
  );
  useDisposables(materials);
  const [papers, bindPaper] = useRefList<Group>();
  const [hung, bindHung] = useRefList<Group>();
  const [lights, bindLight] = useRefList<PointLight>();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    // The crows' going shakes everything that hangs.
    const gust = since === null ? 0 : Math.exp(-since * 0.5);
    papers.current.forEach((paper, index) =>
      paper?.rotation.set(
        wave(t + index, 0.08 + 0.4 * gust, 2.6 + gust * 3),
        wave(t + index * 2, 0.25, 0.9),
        wave(t + index, 0.05, 1.7),
      ),
    );
    hung.current.forEach((each, index) =>
      each?.rotation.set(
        wave(t + index * 1.7, 0.04 + 0.16 * gust, 2.3),
        0,
        wave(t + index * 1.7, 0.03 + 0.12 * gust, 2.9),
      ),
    );
    materials.lit.setValues({
      emissiveIntensity: flicker(t, { slow: [0.12 + 0.5 * gust, 5], fast: [0.08, 17] }) * 0.9,
    });
    lights.current.forEach((light, index) => {
      if (light)
        light.intensity =
          flicker(t + index, { slow: [0.14 + 0.4 * gust, 5], fast: [0.1 + 0.3 * gust, 17] }) * (1.3 - gust);
    });
  });
  return (
    <group position-z={TORII.z}>
      <mesh geometry={shapes.vermilion} material={vermilion} castShadow />
      <mesh geometry={shapes.black} material={black} castShadow />
      <mesh geometry={shapes.rope} material={materials.straw} />
      {STREAMERS.map((x, index) => (
        <group key={x} ref={bindPaper(index)} position={[x, ropeHeight(x), 0.1]}>
          <mesh geometry={shapes.paper} material={materials.paper} />
        </group>
      ))}
      {LANTERNS.map((x, index) => (
        <group key={x} ref={bindHung(index)} position={[x, TORII.tie - 0.05, 0]}>
          <group position-y={-0.2}>
            <mesh geometry={shapes.lantern} material={materials.lit} />
            <mesh geometry={shapes.lanternCaps} material={black} />
            <pointLight ref={bindLight(index)} color="#ff7a3a" distance={1.4} decay={2} />
          </group>
        </group>
      ))}
    </group>
  );
}

function ropeHeight(x: number): number {
  return TORII.tie - 0.02 - SAG * (1 - (x / TORII.x) ** 2);
}

function toriiShapes() {
  const { x, post, tie, lintel, reach } = TORII;
  const posts = [-1, 1].map((side) => {
    const shaft = new CylinderGeometry(post * 0.86, post * 1.08, lintel + 0.06, 32).translate(0, lintel / 2 + 0.03, 0);
    // Leaning in towards the top.
    return shaft.rotateZ(side * 0.035).translate(side * (x + 0.03), 0, 0);
  });
  const curled = (thick: number, deep: number, wide: number, up: number) => {
    const box = new BoxGeometry(wide * 2, thick, deep, 48, 1, 1);
    const position = box.getAttribute("position");
    for (let index = 0; index < position.count; index++)
      position.setY(index, position.getY(index) + up + 0.13 * Math.abs(position.getX(index) / wide) ** 2.4);
    box.computeVertexNormals();
    return box;
  };
  // Three strands laid round one another.
  const strands = [0, 1, 2].map((strand) => {
    const points = Array.from({ length: 90 }, (_, step) => {
      const along = -x + (step / 89) * x * 2;
      const twist = step * 0.62 + (strand / 3) * Math.PI * 2;
      return new Vector3(along, ropeHeight(along) + Math.cos(twist) * 0.017, 0.1 + Math.sin(twist) * 0.017);
    });
    return new TubeGeometry(new CatmullRomCurve3(points), 260, 0.02, 7);
  });
  return {
    vermilion: joined([
      ...posts,
      new BoxGeometry(x * 2 + 0.44, 0.11, 0.09).translate(0, tie, 0),
      new BoxGeometry(0.1, lintel - tie - 0.05, 0.07).translate(0, (lintel + tie) / 2, 0),
      curled(0.1, 0.14, reach - 0.06, lintel + 0.03),
    ]),
    black: joined([
      curled(0.055, 0.21, reach, lintel + 0.105),
      ...[-1, 1].map((side) => new CylinderGeometry(post * 1.3, post * 1.42, 0.17, 32).translate(side * x, 0.06, 0)),
      ...[-1, 1].map((side) => new BoxGeometry(0.024, 0.13, 0.11).translate(side * (x + 0.22), tie, 0)),
    ]),
    rope: joined(strands),
    paper: zigzag(),
    // Paper drawn over hoops, so it pinches in between them.
    lantern: turned(
      Array.from({ length: 49 }, (_, step) => {
        const up = step / 48;
        const hoop = 0.0045 * Math.abs(Math.sin(up * Math.PI * 9));
        return [0.045 + 0.045 * Math.sin(up * Math.PI) ** 0.7 + hoop, 0.1 - up * 0.2] as const;
      }),
      36,
    ),
    lanternCaps: joined([
      new CylinderGeometry(0.047, 0.05, 0.022, 28).translate(0, 0.108, 0),
      new CylinderGeometry(0.05, 0.044, 0.022, 28).translate(0, -0.108, 0),
      new CylinderGeometry(0.003, 0.003, 0.09, 6).translate(0, 0.16, 0),
      new CylinderGeometry(0.008, 0.013, 0.09, 10).translate(0, -0.162, 0),
    ]),
  };
}

/** A paper streamer folded back and forth as it falls, tied at its top. */
function zigzag(): BufferGeometry {
  const folds = 4;
  const sheets = Array.from({ length: folds }, (_, fold) => {
    const sheet = new PlaneGeometry(0.056, 0.078);
    return sheet
      .rotateZ(fold % 2 ? 0.3 : -0.3)
      .translate(fold % 2 ? 0.016 : -0.016, -0.045 - fold * 0.062, fold % 2 ? 0.006 : 0);
  });
  return joined(sheets);
}
