"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Color, type Group, type InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry } from "three";
import { worldSurface } from "../shared/lampGlow";
import { Instances } from "../shared/Instances";
import { useFittedProp, type PropId } from "@/features/characters/core/props";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { MESHY_SWAPS } from "./propSwaps";

/** How tall a lamp post stands next to the trail: a little over a figure (3). */
const POST_HEIGHT = 3.2;
/** Where the Meshy post's lantern hangs off its arm, as shares of the post's height (measured on the model). */
const LAMP_AT = { x: -0.09, y: 0.72 };
const lampGeometry = new SphereGeometry(0.1, 12, 8);
const LAMP_GLOW = new Color("#fbbf24").multiplyScalar(2.2);
const lampMaterial = new MeshStandardMaterial({ color: "#fff1c1", emissive: LAMP_GLOW.clone(), toneMapped: false });

/** Where a post's lamp hangs in the world (as Lanterns places it). */
export function lampPosition({ at: [x, y, z], turn }: { at: Vec3; turn: number }): Vec3 {
  const reach = POST_HEIGHT * LAMP_AT.x;
  return [x + Math.cos(turn) * reach, y + POST_HEIGHT * LAMP_AT.y, z - Math.sin(turn) * reach];
}

/** Posts in one draw and lamps in another; their ground light is a painted lamp pool (lampGlow), not real lights. */
export function Lanterns({ spots }: { spots: readonly { at: Vec3; turn: number }[] }) {
  const post = useFittedProp("lanternPost");
  const posts = useRef<InstancedMesh>(null);
  const lamps = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!posts.current || !lamps.current) return;
    const place = new Object3D();
    spots.forEach(({ at: [x, y, z], turn }, index) => {
      place.position.set(x, y, z);
      place.rotation.set(0, turn, 0);
      place.scale.setScalar(POST_HEIGHT);
      place.updateMatrix();
      posts.current!.setMatrixAt(index, place.matrix);
      place.scale.setScalar(1);
      place.translateX(POST_HEIGHT * LAMP_AT.x);
      place.position.y += POST_HEIGHT * LAMP_AT.y;
      place.updateMatrix();
      lamps.current!.setMatrixAt(index, place.matrix);
    });
    for (const mesh of [posts.current, lamps.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [spots]);
  // Dimmed by day along with their pools on the ground (worldSurface.worldLamps).
  useFrame(() => void lampMaterial.emissive.copy(LAMP_GLOW).multiplyScalar(worldSurface.worldLamps.value));
  if (spots.length === 0) return null;
  return (
    <group>
      <instancedMesh
        key={`p${spots.length}`}
        ref={posts}
        args={[post.geometry, post.material, spots.length]}
        castShadow
      />
      <instancedMesh key={`l${spots.length}`} ref={lamps} args={[lampGeometry, lampMaterial, spots.length]} />
    </group>
  );
}

const BENCH_LENGTH = 1.37;

/** Wooden benches (Meshy) by the trail. */
export function Benches({ spots }: { spots: readonly { at: Vec3; turn: number }[] }) {
  const bench = useFittedProp("islandBench");
  const size = BENCH_LENGTH / bench.size[0];
  // One instanced draw for every bench on the island.
  const items = useMemo(
    () => spots.map(({ at: [x, y, z], turn }) => ({ x, y, z, turn, tilt: 0, size })),
    [spots, size],
  );
  return <Instances name="bancos" geometry={bench.geometry} material={bench.material} items={items} shadows />;
}

/** A swapped kit piece (see MESHY_SWAPS); a boat rocks on the swell (campfires' embers: see Island's Embers). */
export function SwappedPiece({ item }: { item: { piece: string; x: number; y: number; z: number; turn: number } }) {
  const swap = MESHY_SWAPS[item.piece];
  if (!swap) return null;
  const mesh = <FittedMesh prop={swap.prop} height={swap.height} />;
  return (
    <group position={[item.x, item.y, item.z]} rotation-y={item.turn}>
      {item.piece === "boat-row-small" ? <Rocking phase={item.x}>{mesh}</Rocking> : mesh}
    </group>
  );
}

/** A boat on the swell; only boats run this frame loop, not every swapped piece. */
function Rocking({ phase, children }: { phase: number; children: ReactNode }) {
  const rocking = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!rocking.current) return;
    const time = clock.elapsedTime + phase;
    rocking.current.position.y = Math.sin(time * 1.1) * 0.08;
    rocking.current.rotation.z = Math.sin(time * 0.8) * 0.06;
    rocking.current.rotation.x = Math.sin(time * 0.6 + 1) * 0.04;
  });
  return <group ref={rocking}>{children}</group>;
}

function FittedMesh({ prop, height }: { prop: PropId; height: number }) {
  const model = useFittedProp(prop);
  return <mesh geometry={model.geometry} material={model.material} scale={height} castShadow receiveShadow />;
}

/** The hanging wooden sign (Meshy) by the trail's first tile. */
export function TrailSign({ position }: { position: Vec3 }) {
  return (
    <group position={position} rotation-y={Math.PI / 2}>
      <FittedMesh prop="hangingSign" height={1.4} />
    </group>
  );
}
