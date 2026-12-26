"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, type Mesh } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposable, useDisposables } from "../shared/disposal";
import { clamp01 } from "../shared/easing";
import { iceShard } from "../shared/ice";
import { snowMaterial } from "./snowMaterial";

/** Height the snow climbs to (effects units, a figure 1.9 tall): over the head, then down to the knees. */
const WHOLE = 2.15;
const LEGS = 0.62;
/** Per second the snow climbs up the body, and slides back down it. */
const CLIMB_RATE = 1.6;
const SLIDE_RATE = 1.1;
/** The shell of snow: its rings from the feet up, and the points round each. */
const RINGS = 56;
const ROUND = 40;
/** How thick it packs on the body. */
const THICK = 0.13;
/** Ice shards jutting out of the snow. */
const SHARDS = 10;

/**
 * Half the body's width at height `y`: slim at the ankles, wider at the hips and the shoulders,
 * narrow at the neck and round over the head. The snow hugs this outline.
 */
function bodyRadius(y: number): number {
  if (y < 0.5) return 0.2 + y * 0.12;
  if (y < 0.95) return 0.26 + (y - 0.5) * 0.15;
  if (y < 1.45) return 0.33 + (y - 0.95) * 0.12;
  if (y < 1.6) return 0.39 - (y - 1.45) * 1.2;
  if (y < 1.95) return 0.2 + Math.sin(((y - 1.6) / 0.35) * Math.PI) * 0.06;
  // Closed over the crown.
  return 0.2 * Math.sqrt(Math.max(0, 1 - ((y - 1.95) / (WHOLE - 1.95)) ** 2));
}

/** The shell's grid, empty until `packSnow` lays it. */
function emptyShell(): BufferGeometry {
  const shell = new BufferGeometry();
  const count = (RINGS + 1) * (ROUND + 1);
  shell.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  shell.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  shell.setAttribute("aDepth", new BufferAttribute(new Float32Array(count), 1));
  const indices: number[] = [];
  for (let ring = 0; ring < RINGS; ring++) {
    for (let step = 0; step < ROUND; step++) {
      const corner = ring * (ROUND + 1) + step;
      indices.push(corner, corner + ROUND + 1, corner + 1, corner + 1, corner + ROUND + 1, corner + ROUND + 2);
    }
  }
  shell.setIndex(indices);
  return shell;
}

/** Whole turns only, so the shell closes on itself without a seam. */
function clods(angle: number, y: number): number {
  return (
    0.5 +
    0.24 * Math.sin(angle * 2 + y * 5.1) * Math.cos(y * 7.3 - angle) +
    0.17 * Math.sin(angle * 5 - y * 9.7) +
    0.12 * Math.sin(angle * 9 + y * 17) * Math.cos(y * 13)
  );
}

/** Packs the snow on the body up to `top`, heaped at the feet and thinning out where it ends. */
function packSnow(shell: BufferGeometry, top: number): void {
  const position = shell.getAttribute("position");
  const depth = shell.getAttribute("aDepth");
  for (let ring = 0; ring <= RINGS; ring++) {
    const y = (ring / RINGS) * WHOLE;
    for (let step = 0; step <= ROUND; step++) {
      const angle = ((step % ROUND) / ROUND) * Math.PI * 2;
      const lump = clods(angle, y);
      const packed = clamp01((top - y - (lump - 0.5) * 0.22) / 0.2);
      // Closed over the crown, the snow there is a cap, not a ring.
      const crown = clamp01((WHOLE - y) / 0.2);
      const foot = 0.3 * (1 - clamp01(y / 0.4)) ** 2;
      const radius = bodyRadius(y) * (0.75 + 0.35 * packed) + (THICK * (0.45 + 1.1 * lump) + foot) * packed * crown;
      const index = ring * (ROUND + 1) + step;
      position.setXYZ(index, Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      depth.setX(index, packed * 0.12 - 0.01);
    }
  }
  position.needsUpdate = depth.needsUpdate = true;
  shell.computeVertexNormals();
  // The first and last points of a ring are the same spot, met by different faces.
  const normal = shell.getAttribute("normal");
  for (let ring = 0; ring <= RINGS; ring++) {
    const [first, last] = [ring * (ROUND + 1), ring * (ROUND + 1) + ROUND];
    const sum = [0, 1, 2].map((axis) => normal.getComponent(first, axis) + normal.getComponent(last, axis));
    const length = Math.hypot(...sum) || 1;
    for (const index of [first, last]) normal.setXYZ(index, sum[0]! / length, sum[1]! / length, sum[2]! / length);
  }
}

/** Wraps the whole body while `rounds` >= 2, only the legs at 1, gone at 0; in the token's effects frame. */
export function SnowBind({ rounds }: { rounds: number }) {
  const shards = useMemo(() => {
    const random = seededRandom(89);
    return Array.from({ length: SHARDS }, () => ({
      geometry: iceShard(random, 0.18, random() < 0.3),
      y: 0.15 + random() * 1.7,
      angle: random() * Math.PI * 2,
      tilt: 0.5 + random() * 0.6,
      size: 0.16 + random() * 0.14,
    }));
  }, []);
  const shell = useDisposable(useMemo(() => emptyShell(), []));
  const materials = useMemo(
    () => ({
      snow: snowMaterial({ color: "#b4bfc9", shade: "#9cc7ee", glow: 0.01 }),
      ice: new MeshStandardMaterial({
        color: "#d6ecfa",
        emissive: "#2a6fb5",
        emissiveIntensity: 0.25,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
      }),
    }),
    [],
  );
  useDisposables(materials);
  useDisposables(useMemo(() => shards.map(({ geometry }) => geometry), [shards]));

  const mesh = useRef<Mesh>(null);
  const packedTo = useRef(-1);
  const shardMeshes = useRef<(Mesh | null)[]>([]);
  /** How high the snow has climbed right now. */
  const level = useRef(0);

  useFrame(({ clock }, delta) => {
    const target = rounds >= 2 ? WHOLE : rounds === 1 ? LEGS : 0;
    const rate = target > level.current ? CLIMB_RATE : SLIDE_RATE;
    level.current += Math.sign(target - level.current) * Math.min(Math.abs(target - level.current), delta * rate);
    const top = level.current;
    const now = clock.elapsedTime;

    if (mesh.current) mesh.current.visible = top > 0.01;
    if (top !== packedTo.current && mesh.current) {
      packedTo.current = top;
      packSnow(mesh.current.geometry, top);
    }
    shards.forEach((shard, index) => {
      const shardMesh = shardMeshes.current[index];
      if (!shardMesh) return;
      const grown = clamp01((top - shard.y) / 0.25);
      shardMesh.visible = grown > 0.02;
      const radius = bodyRadius(shard.y) + 0.06;
      shardMesh.position.set(Math.cos(shard.angle) * radius, shard.y, Math.sin(shard.angle) * radius);
      shardMesh.rotation.set(0, -shard.angle, 0);
      shardMesh.rotateZ(-shard.tilt);
      // A faint shiver, the cold creaking.
      shardMesh.scale.setScalar(Math.max(0.01, shard.size * grown * (1 + Math.sin(now * 7 + index) * 0.02)));
    });
  });

  return (
    <group>
      <mesh ref={mesh} geometry={shell} material={materials.snow} visible={false} castShadow frustumCulled={false} />
      {shards.map(({ geometry }, index) => (
        <mesh
          key={index}
          ref={(shardMesh) => {
            shardMeshes.current[index] = shardMesh;
          }}
          geometry={geometry}
          material={materials.ice}
          visible={false}
        />
      ))}
    </group>
  );
}
