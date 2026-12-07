"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Object3D,
  Vector3,
  type InstancedMesh,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { worldNow } from "../world/now";
import type { IslandShape } from "./terrain";

/** Two flocks of birds wheeling far out over the sea by day, each this many strong. */
const FLOCKS = 2;
const BIRDS = 11;
const WINGSPAN = 0.55;
/** The wingbeat clock, shared by every bird's shader. */
const FLAP_TIME = { value: 0 };

/** A bird as a silhouette: a body and two wings that beat (their tips lifted in the shader). */
function birdGeometry(): BufferGeometry {
  const half = WINGSPAN / 2;
  // x across the wings, z along the body (head at +z).
  const positions = [
    0,
    0,
    0.12,
    -half,
    0,
    -0.02,
    0,
    0,
    -0.08,
    0,
    0,
    0.12,
    0,
    0,
    -0.08,
    half,
    0,
    -0.02,
    0,
    0,
    -0.08,
    -0.05,
    0,
    -0.18,
    0.05,
    0,
    -0.18,
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return geometry;
}

interface Bird {
  flock: number;
  /** Its place in the flock, behind and beside the leader. */
  offset: Vector3;
  beat: number;
}

/** Birds far off over the water, flapping and gliding in loose wheeling flocks; they roost at night and in rain. */
export function Flocks({ shape }: { shape: IslandShape }) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => birdGeometry(), []);
  const material = useMemo(() => {
    const result = new MeshBasicMaterial({ color: "#14161a", side: DoubleSide, transparent: true });
    result.onBeforeCompile = (shader) => {
      shader.uniforms.uFlapTime = FLAP_TIME;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uFlapTime;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          // Beats a few strokes, then glides with wings held up a little, each bird on its own clock.
          float seed = float(gl_InstanceID) * 1.7;
          float cycle = mod(uFlapTime * 0.35 + seed, 3.0);
          float stroke = cycle < 1.8 ? sin(uFlapTime * 9.0 + seed * 3.0) : 0.25;
          transformed.y += abs(position.x) * stroke * 0.9;`,
        );
    };
    return result;
  }, []);
  const birds = useMemo((): Bird[] => {
    const random = seededRandom(5_113);
    return Array.from({ length: FLOCKS * BIRDS }, (_, index) => {
      const rank = index % BIRDS;
      const side = rank % 2 === 0 ? 1 : -1;
      return {
        flock: Math.floor(index / BIRDS),
        // A ragged V: each pair further back and out than the last.
        offset: new Vector3(
          side * Math.ceil(rank / 2) * 0.7 + (random() - 0.5) * 0.5,
          (random() - 0.5) * 0.6,
          -Math.ceil(rank / 2) * 0.8 + (random() - 0.5) * 0.4,
        ),
        beat: random(),
      };
    });
  }, []);
  const holder = useMemo(() => new Object3D(), []);
  const ahead = useMemo(() => new Vector3(), []);
  const reach = Math.max(shape.halfWidth, shape.halfDepth) + 12;

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ clock }) => {
    const target = mesh.current;
    if (!target) return;
    const time = clock.elapsedTime;
    FLAP_TIME.value = time;
    const shown = worldNow.daylight * (1 - worldNow.rain);
    target.visible = shown > 0.05;
    material.setValues({ opacity: Math.min(1, shown * 1.5) });
    if (!target.visible) return;
    const leader = (flock: number, t: number, out: Vector3) => {
      const angle = t * (0.045 + flock * 0.02) * (flock % 2 === 0 ? 1 : -1) + flock * 2.6;
      const radius = reach * (1 + flock * 0.25) + Math.sin(t * 0.07 + flock) * 6;
      return out.set(
        Math.cos(angle) * radius,
        10 + flock * 3 + Math.sin(t * 0.21 + flock) * 1.5,
        shape.centerZ + Math.sin(angle) * radius * 0.8,
      );
    };
    birds.forEach((bird, index) => {
      leader(bird.flock, time, holder.position);
      leader(bird.flock, time + 0.5, ahead);
      holder.lookAt(ahead);
      holder.translateX(bird.offset.x);
      holder.translateY(bird.offset.y + Math.sin(time * 0.8 + bird.beat * 6) * 0.15);
      holder.translateZ(bird.offset.z);
      holder.updateMatrix();
      target.setMatrixAt(index, holder.matrix);
    });
    target.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      name="bandos de pássaros"
      args={[geometry, material, birds.length]}
      frustumCulled={false}
    />
  );
}
