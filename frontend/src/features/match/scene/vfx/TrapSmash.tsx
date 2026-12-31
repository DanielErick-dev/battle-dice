"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  MeshStandardMaterial,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { useAge, useTriggerAge } from "@/features/shared/three/useAge";
import { context2d } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { parkMiller } from "@/features/characters/shared/hash";
import { brokenStone } from "@/features/characters/shared/brokenStone";

const IMPACT_SECONDS = 1.2;
const SHARD_COUNT = 14;
const GRAVITY = 9;

/** Mounts its children `seconds` after it mounts itself, to line effects up with a clip's beat. */
export function Delayed({ seconds, children }: { seconds: number; children: ReactNode }) {
  const [shown, setShown] = useState(seconds <= 0);
  const age = useAge();
  useFrame(({ clock }) => {
    if (!shown && age(clock.elapsedTime) >= seconds) setShown(true);
  });
  return shown ? children : null;
}

/** Blades driven into the ground, inside the token's effect scale; pooled, replays `delay` s after each new `trigger`. */
export function SwordImpact({ color, trigger, delay = 0 }: { color: string; trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const shardRefs = useRef<(Mesh | null)[]>([]);
  const crack = useRef<MeshBasicMaterial>(null);
  const wave = useRef<Mesh>(null);
  const waveMaterial = useRef<MeshBasicMaterial>(null);
  // Thrown a new way on every use, as when each use mounted afresh.
  const [thrown, setThrown] = useState(() => ({ trigger, shards: launchShards() }));
  if (thrown.trigger !== trigger) setThrown({ trigger, shards: launchShards() });
  const shards = thrown.shards;
  const cracks = useCrackTexture();
  const stones = useMemo(() => [brokenStone(1), brokenStone(2), brokenStone(3)], []);
  const stone = useMemo(
    () => new MeshStandardMaterial({ color: "#6d6675", vertexColors: true, flatShading: true, roughness: 0.95 }),
    [],
  );
  useDisposables(stones);
  useDisposables(stone);
  // Only lit by what broke it: a hint of its colour, the stone still a stone.
  useEffect(() => void stone.setValues({ emissive: color, emissiveIntensity: 0.1 }), [stone, color]);
  const glow = useMemo(() => new Color(color).multiplyScalar(2.4), [color]);
  const age = useTriggerAge(trigger, delay);

  useFrame(({ clock }) => {
    const seconds = age(clock.elapsedTime);
    const t = seconds / IMPACT_SECONDS;
    const playing = t >= 0 && t < 1;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;

    for (let index = 0; index < shards.length; index++) {
      const shard = shards[index];
      const mesh = shardRefs.current[index];
      if (!shard || !mesh) continue;
      const height = shard.velocity[1] * seconds - (GRAVITY * seconds * seconds) / 2;
      mesh.position.set(shard.velocity[0] * seconds, Math.max(0.05, 0.1 + height), shard.velocity[2] * seconds);
      mesh.rotation.set(shard.spin[0] * seconds, shard.spin[1] * seconds, shard.spin[2] * seconds);
      mesh.scale.setScalar(shard.size * (1 - t * t));
    }

    if (crack.current) crack.current.opacity = Math.min(1, t * 12) * (1 - t) ** 0.7;
    wave.current?.scale.setScalar(0.4 + (1 - (1 - t) ** 3) * 2.6);
    if (waveMaterial.current) waveMaterial.current.opacity = 0.8 * (1 - t);
  });

  return (
    <group ref={root} visible={false}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.06}>
        <planeGeometry args={[2.4, 2.4]} />
        <meshBasicMaterial
          ref={crack}
          map={cracks}
          color={glow}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.07}>
        <ringGeometry args={[0.5, 0.62, 48]} />
        <meshBasicMaterial
          ref={waveMaterial}
          color={glow}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {shards.map((shard, index) => (
        <mesh
          key={index}
          geometry={stones[index % stones.length]}
          material={stone}
          ref={(mesh) => {
            shardRefs.current[index] = mesh;
          }}
        ></mesh>
      ))}
    </group>
  );
}

/** Stone shards thrown up and out in every direction, each tumbling its own way. */
function launchShards() {
  return Array.from({ length: SHARD_COUNT }, (_, index) => {
    const angle = (index / SHARD_COUNT) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 1.4 + Math.random() * 1.6;
    return {
      velocity: [Math.cos(angle) * speed, 2.5 + Math.random() * 2.5, Math.sin(angle) * speed] as Vec3,
      spin: [Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6] as Vec3,
      size: 0.06 + Math.random() * 0.08,
    };
  });
}

/** What a smashed trap leaves on its tile for the rest of the game (the face itself shows the wreck). */
export function SmashedTrapMark({ tile, position, color }: { tile: number; position: Vec3; color: string }) {
  const cracks = useCrackTexture();
  const glowMaterial = useRef<MeshBasicMaterial>(null);
  const glow = useMemo(() => new Color(color).multiplyScalar(2.2), [color]);
  const rubble = useMemo(() => scatterRubble(tile), [tile]);
  useFrame(({ clock }) => {
    if (glowMaterial.current) glowMaterial.current.opacity = 0.6 + Math.sin(clock.elapsedTime * 2.2) * 0.25;
  });

  const top = position[1] + TILE_HEIGHT / 2;
  return (
    <group position={[position[0], top, position[2]]}>
      <mesh position-y={0.014} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[TILE_SIZE * 0.9, TILE_SIZE * 0.9]} />
        <meshBasicMaterial
          ref={glowMaterial}
          map={cracks}
          color={glow}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {rubble.map((rock, index) => (
        <mesh key={index} position={rock.position} rotation={rock.rotation} scale={rock.size}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#1d1726" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** Chunks of broken stone lying on the tile, laid out the same way every time for that tile. */
function scatterRubble(tile: number) {
  const random = parkMiller(tile * 7919 + 1);
  return Array.from({ length: 7 }, () => {
    const angle = random() * Math.PI * 2;
    const reach = 0.25 + random() * 0.5;
    const size = 0.06 + random() * 0.08;
    return {
      position: [Math.cos(angle) * reach, size * 0.6, Math.sin(angle) * reach] as Vec3,
      rotation: [random() * Math.PI, random() * Math.PI, random() * Math.PI] as Vec3,
      size,
    };
  });
}

let crackTexture: CanvasTexture | null = null;

/** White cracks (tinted by the material) running out from the middle: one texture shared by every pooled impact. */
function useCrackTexture() {
  return useMemo(() => (crackTexture ??= new CanvasTexture(drawCracks())), []);
}

/** Jagged cracks branching out from a shattered centre, from a fixed seed. */
function drawCracks(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = context2d(canvas);
  context.translate(size / 2, size / 2);
  context.strokeStyle = "white";
  context.lineCap = "round";
  context.lineJoin = "round";

  const random = parkMiller(11);

  const crack = (x: number, y: number, angle: number, length: number, width: number) => {
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x, y);
    let travelled = 0;
    while (travelled < length) {
      const step = 8 + random() * 10;
      angle += (random() - 0.5) * 0.9;
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      travelled += step;
      context.lineTo(x, y);
      if (width > 1.5 && random() < 0.18) {
        context.stroke();
        crack(x, y, angle + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.6), length * 0.4, width * 0.55);
        context.lineWidth = width;
        context.beginPath();
        context.moveTo(x, y);
      }
    }
    context.stroke();
  };

  const arms = 9;
  for (let index = 0; index < arms; index += 1) {
    crack(0, 0, (index / arms) * Math.PI * 2 + random() * 0.5, 70 + random() * 45, 4);
  }
  // The shattered middle.
  context.fillStyle = "white";
  context.beginPath();
  context.arc(0, 0, 9, 0, Math.PI * 2);
  context.fill();
  return canvas;
}
