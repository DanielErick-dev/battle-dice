"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, type Group, type MeshBasicMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { useTriggerAge } from "@/features/shared/three/useAge";

const SPIKES = 9;
const RISE_SECONDS = 0.18;
const HOLD_SECONDS = 0.55;
const SINK_SECONDS = 0.35;
const SPIKE_HEIGHT = 1.1;
const FLASH_OPACITY = 0.8;
// Past 1.0 so the tips glow through the bloom pass.
const HOT_TIP = new Color("#ff3b1f").multiplyScalar(2.2);

/** A hidden trap giving itself away; pooled: stays mounted and replays at `position` on each new `trigger`. */
export function HiddenTrapBurst({ position, trigger }: { position: Vec3; trigger: number | null }) {
  const root = useRef<Group>(null);
  const spikes = useRef<Group>(null);
  const flash = useRef<MeshBasicMaterial>(null);
  const age = useTriggerAge(trigger);
  const [x, , z] = position;
  const layout = useMemo(() => {
    const random = seededRandom(x * 131 + z * 71);
    return Array.from({ length: SPIKES }, (_, i) => {
      const angle = (i / SPIKES) * Math.PI * 2 + random() * 0.5;
      const radius = i === 0 ? 0 : TILE_SIZE * (0.18 + random() * 0.2);
      return {
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        scale: 0.7 + random() * 0.5,
      };
    });
  }, [x, z]);

  useFrame(({ clock }) => {
    if (!spikes.current || !root.current) return;
    const t = age(clock.elapsedTime);
    if (t === Infinity && !root.current.visible) return;
    const rise = Math.min(1, t / RISE_SECONDS);
    const sink = Math.min(1, Math.max(0, (t - RISE_SECONDS - HOLD_SECONDS) / SINK_SECONDS));
    const out = rise * (1 - sink);
    spikes.current.scale.y = Math.max(0.001, out);
    root.current.visible = out > 0.001;
    if (flash.current) flash.current.opacity = FLASH_OPACITY * out;
  });

  return (
    <group ref={root} visible={false} position={[position[0], position[1] + TILE_HEIGHT / 2, position[2]]}>
      <group ref={spikes}>
        {layout.map(({ x, z, scale }, i) => (
          // One unit cone scaled per spike, so a new spot never rebuilds the geometry.
          <mesh key={i} position={[x, (SPIKE_HEIGHT * scale) / 2, z]} scale={scale} castShadow>
            <coneGeometry args={[0.1, SPIKE_HEIGHT, 6]} />
            <meshStandardMaterial
              color="#2a2326"
              metalness={0.8}
              roughness={0.35}
              emissive={HOT_TIP}
              emissiveIntensity={0.25}
            />
          </mesh>
        ))}
      </group>
      {/* A glow on the stone instead of a light: adding lights recompiles every material. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <circleGeometry args={[TILE_SIZE * 0.55, 32]} />
        <meshBasicMaterial
          ref={flash}
          color={HOT_TIP}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
