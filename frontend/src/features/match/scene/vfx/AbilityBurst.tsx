"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { beamTexture } from "@/features/characters/shared/beamTexture";
import { useCanvasTexture } from "@/features/characters/shared/canvas";
import { useTriggerAge } from "@/features/shared/three/useAge";

const BURST_SECONDS = 1.3;
const COLUMN_HEIGHT = 2.6;
/** Low enough that the gesture it goes off on still shows through. */
const COLUMN_OPACITY = 0.3;

/** Inside the token's effect scale; stays mounted (pooled) and replays `delay` seconds after each new `trigger`. */
export function AbilityBurst({ color, trigger, delay = 0 }: { color: string; trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const wave = useRef<Mesh>(null);
  const waveMaterial = useRef<MeshBasicMaterial>(null);
  const column = useRef<Mesh>(null);
  const columnMaterial = useRef<MeshBasicMaterial>(null);
  const age = useTriggerAge(trigger, delay);
  // Past 1.0 so it glows through the bloom pass.
  const glow = useMemo(() => new Color(color).multiplyScalar(2.4), [color]);
  const rays = useCanvasTexture(columnRays);

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime) / BURST_SECONDS;
    const playing = t >= 0 && t < 1;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;

    const spread = 1 - (1 - t) ** 3;
    wave.current?.scale.setScalar(0.3 + spread * 2.4);
    if (waveMaterial.current) waveMaterial.current.opacity = 0.9 * (1 - t);

    const rise = Math.min(1, t * 4);
    column.current?.scale.set(1 - t * 0.6, rise, 1 - t * 0.6);
    if (columnMaterial.current) columnMaterial.current.opacity = COLUMN_OPACITY * (1 - t) ** 1.5;
  });

  return (
    <group ref={root} visible={false}>
      <mesh ref={wave} rotation-x={-Math.PI / 2} position-y={0.05}>
        <ringGeometry args={[0.55, 0.7, 48]} />
        <meshBasicMaterial
          ref={waveMaterial}
          color={glow}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={column} position-y={COLUMN_HEIGHT / 2}>
        <cylinderGeometry args={[0.55, 0.75, COLUMN_HEIGHT, 32, 1, true]} />
        <meshBasicMaterial
          ref={columnMaterial}
          map={rays}
          color={glow}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <Sparkles
        count={36}
        scale={[1.6, COLUMN_HEIGHT, 1.6]}
        position-y={COLUMN_HEIGHT / 2}
        size={6}
        speed={3}
        color={color}
      />
    </group>
  );
}

const columnRays = () =>
  beamTexture({
    midStop: 0.35,
    midAlpha: 0.4,
    streakEvery: 6,
    streakWidth: (x) => 2 + (x % 3),
    streakAlpha: 0.25,
    streakAlphaStep: 0.14,
  });
