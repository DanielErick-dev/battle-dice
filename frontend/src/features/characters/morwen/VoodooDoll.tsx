"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MeshStandardMaterial, Vector3, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { FIGURE_HEIGHT } from "../core/figure";
import { useAge } from "@/features/shared/three/useAge";
import { AdditiveMaterial } from "../shared/additive";
import { useDisposables } from "../shared/disposal";
import { easeOutBack, easeOutCubic, ramp, smoothstep } from "../shared/easing";
import { useSoftDisc } from "../shared/softDisc";
import { placeOf, type Figures, type Spot } from "./beastAct";
import { BEAST_MS } from "./beastTiming";
import { Silk } from "./strands";

const LIFE = BEAST_MS.pins / 1000;
/** When each needle goes in (seconds), and where it comes from round the doll. */
const NEEDLES: readonly { at: number; from: Spot; into: Spot }[] = [
  { at: 0.6, from: [1.1, 0.6, 0.7], into: [0.06, 0.08, 0.1] },
  { at: 0.88, from: [-1.2, 0.3, 0.6], into: [-0.1, -0.12, 0.1] },
  { at: 1.16, from: [0.2, 1.3, 0.6], into: [0.02, 0.34, 0.1] },
];
const FLIGHT = 0.16;
const STRUCK = 1.2;
/** Held out beside her, towards the camera and below the banner. */
const ASIDE = 1.25;
const NEARER = 1.3;
const HELD_AT = 0.95;
const from = new Vector3();
const to = new Vector3();
const facing = new Vector3();
const aside = new Vector3();

interface VoodooDollProps {
  ownerId: string;
  ownerTile: Spot;
  targetId: string;
  targetTile: Spot;
  /** Whoever it was meant for was protected: it chars instead. */
  failed: boolean;
  figures: Figures;
}

/** A burlap doll held out beside her, needles driven into it one by one and a red thread to the one who feels them. */
export function VoodooDoll({ ownerId, ownerTile, targetId, targetTile, failed, figures }: VoodooDollProps) {
  const root = useRef<Group>(null);
  const doll = useRef<Group>(null);
  const needles = useRef<Group>(null);
  const pain = useRef<Mesh>(null);
  const age = useAge();
  const disc = useSoftDisc();
  const silk = useMemo(() => new Silk("#ff2038", 0.8), []);
  useEffect(() => () => silk.dispose(), [silk]);
  const cloth = useMemo(
    () => ({
      burlap: new MeshStandardMaterial({ color: "#a8814f", roughness: 1 }),
      seam: new MeshStandardMaterial({ color: "#2a1712", roughness: 1 }),
      heart: new MeshStandardMaterial({
        color: "#8f0f1e",
        roughness: 0.8,
        emissive: "#ff1030",
        emissiveIntensity: 0.4,
      }),
      steel: new MeshStandardMaterial({ color: "#d8dde6", roughness: 0.25, metalness: 0.8 }),
    }),
    [],
  );
  useDisposables(cloth);

  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node || !doll.current || !needles.current) return;
    const t = age(clock.elapsedTime);
    placeOf(from, figures, ownerId, ownerTile);
    placeOf(to, figures, targetId, targetTile);
    const shown = easeOutBack(ramp(t, 0, 0.35)) * (1 - smoothstep(ramp(t, LIFE - 0.3, 0.3)));
    node.visible = shown > 0.01;
    facing.subVectors(camera.position, from).setY(0).normalize();
    node.position
      .copy(from)
      .addScaledVector(facing, NEARER)
      .add(aside.set(facing.z, 0, -facing.x).multiplyScalar(ASIDE))
      .setY(from.y + HELD_AT + Math.sin(t * 3) * 0.06);
    facing.subVectors(camera.position, node.position);
    node.rotation.y = Math.atan2(facing.x, facing.z) + Math.sin(t * 2.2) * 0.25;
    node.scale.setScalar(Math.max(1e-3, shown * 1.6));
    let jolt = 0;
    NEEDLES.forEach(({ at, from: start, into }, index) => {
      const needle = needles.current?.children[index];
      if (!needle) return;
      const flown = easeOutCubic(ramp(t, at - FLIGHT, FLIGHT));
      needle.visible = t > at - FLIGHT;
      needle.position.set(
        start[0] + (into[0] - start[0]) * flown,
        start[1] + (into[1] - start[1]) * flown,
        start[2] + (into[2] - start[2]) * flown,
      );
      if (t > at) jolt = Math.max(jolt, Math.exp(-(t - at) * 9));
    });
    doll.current.rotation.set(jolt * 0.5, 0, Math.sin(t * 60) * 0.18 * jolt);
    doll.current.scale.setScalar(1 - jolt * 0.12);
    const charred = failed ? smoothstep(ramp(t, STRUCK, 0.4)) : 0;
    cloth.burlap.color.set("#a8814f").multiplyScalar(1 - charred * 0.92);

    silk.begin();
    const reach = failed ? 0 : ramp(t, 0.25, 0.5) * (1 - ramp(t, LIFE - 0.25, 0.2));
    if (reach > 0) {
      facing.copy(node.position);
      to.y += FIGURE_HEIGHT * 0.55;
      silk.thread(
        facing,
        to,
        { sag: 0.6 * (1 - jolt), threads: 1, spread: 0, thickness: 0.008 },
        clock.elapsedTime,
        reach,
      );
    }
    silk.end();
    if (pain.current) {
      const flash = failed ? 0 : Math.max(0, 1 - Math.abs(t - STRUCK - 0.1) * 2.6);
      pain.current.visible = flash > 0.01;
      pain.current.position.copy(to);
      pain.current.quaternion.copy(camera.quaternion);
      pain.current.scale.setScalar(1.6 + flash * 1.6);
      (pain.current.material as MeshBasicMaterial).opacity = flash * 0.6;
    }
  });

  return (
    <>
      <group ref={root} visible={false}>
        <group ref={doll}>
          <Body cloth={cloth} />
        </group>
        <group ref={needles}>
          {NEEDLES.map(({ from: start, into }, index) => (
            <Needle key={index} from={start} into={into} steel={cloth.steel} head={cloth.heart} />
          ))}
        </group>
      </group>
      <primitive object={silk.lines} />
      <mesh ref={pain} visible={false} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <AdditiveMaterial map={disc} color="#ff1030" opacity={0} />
      </mesh>
    </>
  );
}

interface Cloth {
  burlap: MeshStandardMaterial;
  seam: MeshStandardMaterial;
  heart: MeshStandardMaterial;
}

/** Sewn from sackcloth: a big lopsided head, stubby limbs, crossed-out eyes and a red heart stitched on. */
function Body({ cloth: { burlap, seam, heart } }: { cloth: Cloth }) {
  return (
    <>
      <mesh material={burlap} position={[0, 0.34, 0]} scale={[1, 0.92, 0.8]}>
        <sphereGeometry args={[0.21, 16, 12]} />
      </mesh>
      <mesh material={burlap} position={[0, 0, 0]} scale={[1, 1, 0.75]}>
        <capsuleGeometry args={[0.14, 0.18, 6, 12]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh material={burlap} position={[side * 0.24, 0.08, 0]} rotation-z={side * 1.05}>
            <capsuleGeometry args={[0.055, 0.2, 5, 10]} />
          </mesh>
          <mesh material={burlap} position={[side * 0.09, -0.3, 0]} rotation-z={side * 0.14}>
            <capsuleGeometry args={[0.062, 0.2, 5, 10]} />
          </mesh>
          {[0.8, -0.8].map((lean) => (
            <mesh key={lean} material={seam} position={[side * 0.08, 0.37, 0.165]} rotation-z={lean}>
              <boxGeometry args={[0.085, 0.017, 0.016]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh material={seam} position={[0, 0.25, 0.162]}>
        <boxGeometry args={[0.14, 0.014, 0.016]} />
      </mesh>
      {[-0.045, 0, 0.045].map((x) => (
        <mesh key={x} material={seam} position={[x, 0.25, 0.165]}>
          <boxGeometry args={[0.012, 0.05, 0.016]} />
        </mesh>
      ))}
      <mesh material={heart} position={[0.05, 0.06, 0.1]} scale={[1, 1.1, 0.4]}>
        <sphereGeometry args={[0.055, 12, 8]} />
      </mesh>
    </>
  );
}

function Needle({
  from: start,
  into,
  steel,
  head,
}: {
  from: Spot;
  into: Spot;
  steel: MeshStandardMaterial;
  head: MeshStandardMaterial;
}) {
  const aim = useRef<Group>(null);
  useEffect(() => {
    // Pointing the way it flies: the group's own y runs out to the head.
    aim.current?.quaternion.setFromUnitVectors(
      new Vector3(0, 1, 0),
      new Vector3(start[0] - into[0], start[1] - into[1], start[2] - into[2]).normalize(),
    );
  }, [start, into]);
  return (
    <group ref={aim} visible={false}>
      <mesh material={steel} position-y={0.2}>
        <cylinderGeometry args={[0.012, 0.004, 0.42, 6]} />
      </mesh>
      <mesh material={head} position-y={0.42}>
        <sphereGeometry args={[0.038, 10, 8]} />
      </mesh>
    </group>
  );
}
