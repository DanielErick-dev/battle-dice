"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { BufferAttribute, BufferGeometry, Vector3, type Color, type Points, type PointsMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { AdditivePointsMaterial } from "./additive";
import { useDisposable } from "./disposal";
import { useSoftDisc } from "./softDisc";

export interface BreathLook {
  color: Color;
  count: number;
  /** Seconds each mote lives, and over how long they leave. */
  life: number;
  spread: number;
  /** Shares of the figure's height: how far they fly, how wide the cone opens, how much they rise (or sink), their size. */
  reach: number;
  wide: number;
  rise: number;
  size: number;
}

/**
 * Motes blown off someone's hand or lips. `blown`: where and which way (world), and the seconds since; null while nothing
 * is. `size`: the figure's height in the world.
 */
export interface Blown {
  from: Vector3;
  way: Vector3;
  seconds: number;
  size: number;
}

export function Breath({ look, blown }: { look: BreathLook; blown: RefObject<Blown | null> }) {
  const points = useRef<Points<BufferGeometry, PointsMaterial>>(null);
  const disc = useSoftDisc();
  const { count, life, spread } = look;
  const motes = useMemo(() => {
    const random = seededRandom(count * 31 + 7);
    return Array.from({ length: count }, () => ({
      leaves: random() * spread,
      out: [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1] as const,
      speed: 0.45 + random() * 0.55,
      whirl: random() * Math.PI * 2,
    }));
  }, [count, spread]);
  const geometry = useDisposable(
    useMemo(() => {
      const made = new BufferGeometry();
      made.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
      return made;
    }, [count]),
  );
  const scratch = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const node = points.current;
    if (!node) return;
    const now = blown.current;
    node.visible = now !== null && now.seconds >= 0 && now.seconds < life + spread;
    if (!node.visible || !now) return;
    const { from, way, seconds, size } = now;
    const place = node.geometry.getAttribute("position") as BufferAttribute;
    motes.forEach(({ leaves, out, speed, whirl }, index) => {
      const t = Math.min(1, Math.max(0, (seconds - leaves) / life));
      // Fast off the lips, then hanging in the air.
      const gone = 1 - (1 - t) ** 2.4;
      const open = gone * look.wide * size;
      scratch.copy(from).addScaledVector(way, gone * speed * look.reach * size);
      scratch.x += out[0] * open + Math.sin(whirl + seconds * 2.2) * 0.012 * size * t;
      scratch.y += out[1] * open + look.rise * size * t * t;
      scratch.z += out[2] * open + Math.cos(whirl + seconds * 1.7) * 0.012 * size * t;
      node.parent?.worldToLocal(scratch);
      place.setXYZ(index, scratch.x, scratch.y, scratch.z);
    });
    place.needsUpdate = true;
    const { material } = node;
    material.size = look.size * size;
    material.opacity = Math.min(1, seconds * 8) * (1 - Math.max(0, (seconds - spread) / life) ** 1.5);
  });

  return (
    <points ref={points} geometry={geometry} visible={false} frustumCulled={false}>
      <AdditivePointsMaterial map={disc} color={look.color} sizeAttenuation />
    </points>
  );
}
