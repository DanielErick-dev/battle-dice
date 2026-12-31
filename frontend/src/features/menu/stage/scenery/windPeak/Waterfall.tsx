"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, MeshBasicMaterial, PlaneGeometry, SpriteMaterial } from "three";
import { useCanvasTexture, type Painter } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { wave } from "../kit/motion";
import { GROUND } from "./layout";

/** Where the spring spills over the summit's lip (stage units, origin on his floor) and how it falls. */
const FALLS = [
  { x: -1.1, z: 1.15, width: 0.17, drop: 0.9 },
  { x: -0.99, z: 1.27, width: 0.3, drop: 1.1 },
];
/** How far the sheet bows out past the rim before it drops, and how fast the water runs down it. */
const LIP = 0.12;
const FLOW = 1.1;
const ROWS = 14;

/** Long streaks of white water on a clear ground, tiling top to bottom. */
const paintStreaks: Painter = (context, size, random) => {
  context.clearRect(0, 0, size, size);
  for (let streak = 0; streak < 70; streak++) {
    const x = random() * size;
    const width = 1 + random() * 4;
    const top = random() * size;
    const length = size * (0.3 + random() * 0.6);
    const alpha = 0.25 + random() * 0.55;
    // Drawn twice, a size apart, so the streak wraps over the seam.
    for (const offset of [0, -size]) {
      const gradient = context.createLinearGradient(0, top + offset, 0, top + offset + length);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(0.4, `rgba(235,248,255,${alpha})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = gradient;
      context.fillRect(x, top + offset, width, length);
    }
  }
};

/** A sheet over the rim: flat at the top, bowing out, then straight down (local +z faces away from the stage). */
function fallGeometry(width: number, drop: number): PlaneGeometry {
  const geometry = new PlaneGeometry(width, 1, 1, ROWS);
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const down = 0.5 - position.getY(index);
    position.setY(index, -down * drop);
    position.setZ(index, LIP * Math.sqrt(down) * (1 - down * 0.3));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Water pouring off the summit's lip: streaks running down, foam where it tips over and mist below. */
export function Waterfall() {
  const streaks = useCanvasTexture({ size: 256, draw: paintStreaks, seed: 41, tile: true });
  const disc = useSoftDisc();
  const parts = useMemo(() => {
    const back = streaks.clone();
    back.needsUpdate = true;
    return {
      sheet: new MeshBasicMaterial({ color: "#7fb4cc", transparent: true, opacity: 0.55, depthWrite: false }),
      streaks: new MeshBasicMaterial({
        map: streaks,
        color: "#e8f7ff",
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      slow: new MeshBasicMaterial({
        map: back,
        color: "#bfe3f5",
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      foam: new SpriteMaterial({ map: disc, color: "#f4fbff", transparent: true, opacity: 0.7, depthWrite: false }),
      mist: new SpriteMaterial({ map: disc, color: "#d8eef8", transparent: true, opacity: 0.35, depthWrite: false }),
      geometries: FALLS.map(({ width, drop }) => fallGeometry(width, drop)),
      back,
    };
  }, [streaks, disc]);
  useDisposables(parts);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    parts.streaks.map?.offset.setY((parts.streaks.map.offset.y + delta * FLOW) % 1);
    parts.slow.map?.offset.setY((parts.slow.map.offset.y + delta * FLOW * 0.6) % 1);
    parts.mist.setValues({ opacity: 0.3 + wave(t, 0.08, 2.3) });
    parts.foam.setValues({ opacity: 0.62 + wave(t, 0.1, 5.1) });
  });

  return (
    <>
      {FALLS.map(({ x, z, width, drop }, index) => (
        <group key={index} position={[x, GROUND + 0.03, z]} rotation-y={Math.atan2(x, z)}>
          <mesh geometry={parts.geometries[index]} material={parts.sheet} renderOrder={3} />
          <mesh geometry={parts.geometries[index]} material={parts.slow} renderOrder={4} position-z={0.004} />
          <mesh geometry={parts.geometries[index]} material={parts.streaks} renderOrder={5} position-z={0.008} />
          <sprite material={parts.foam} position={[0, 0.02, 0.06]} scale={[width * 1.3, 0.1, 1]} renderOrder={6} />
          <sprite material={parts.mist} position={[0, -drop * 0.85, LIP + 0.04]} scale={width * 2.2} renderOrder={6} />
        </group>
      ))}
    </>
  );
}
