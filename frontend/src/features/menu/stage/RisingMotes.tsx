"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, type CanvasTexture } from "three";
import { AdditivePointsMaterial } from "@/features/characters/shared/additive";
import { useCanvasTexture } from "@/features/characters/shared/canvas";
import { FLOOR_Y } from "./layout";
import { MOTE_LOOKS, type MoteId, type MoteLook } from "./moteLooks";

/** The height of the air they cross before starting again. */
const MOTE_RISE = 2.1;

/** Glowing motes drifting through the air round the figure, each stage with its own look. */
export function RisingMotes({ look: id, color, count }: { look: MoteId; color: string; count: number }) {
  const look: MoteLook = MOTE_LOOKS[id];
  const share = Math.max(1, Math.round((count * look.density) / look.sprites.length));
  return look.sprites.map((sprite, index) => (
    <Motes key={`${id}${index}`} look={look} draw={sprite.draw} color={sprite.color ?? color} count={share} />
  ));
}

function Motes({
  look,
  draw,
  color,
  count,
}: {
  look: MoteLook;
  draw: () => CanvasTexture;
  color: string;
  count: number;
}) {
  const sprite = useCanvasTexture(draw);
  const { geometry, motes } = useMemo(() => {
    const motes = Array.from({ length: count }, () => spawnMote(look, true));
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return { geometry, motes };
  }, [look, count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const positions = geometry.getAttribute("position") as BufferAttribute;
    const time = state.clock.elapsedTime;
    motes.forEach((mote, index) => {
      mote.height += mote.speed * delta;
      if (mote.height > MOTE_RISE || mote.height < 0) Object.assign(mote, spawnMote(look, false));
      const sway = Math.sin(time * look.swayRate + mote.phase) * look.sway;
      positions.setXYZ(
        index,
        Math.cos(mote.angle) * mote.radius + sway,
        FLOOR_Y + mote.height,
        Math.sin(mote.angle) * mote.radius,
      );
    });
    positions.needsUpdate = true;
  });

  return (
    // The points move every frame, so their first bounds would soon cull them wrongly.
    <points geometry={geometry} frustumCulled={false}>
      <AdditivePointsMaterial map={sprite} color={new Color(color).multiplyScalar(1.6)} size={look.size} />
    </points>
  );
}

/** A new mote where its way begins (the floor, or the top for a falling one), or `anywhere` along it. */
function spawnMote({ speed: [slowest, fastest] }: MoteLook, anywhere: boolean) {
  const speed = slowest + Math.random() * (fastest - slowest);
  const start = speed < 0 ? MOTE_RISE : 0;
  return {
    height: anywhere ? Math.random() * MOTE_RISE : start,
    angle: Math.random() * Math.PI * 2,
    radius: 0.25 + Math.random() * 0.5,
    speed,
    phase: Math.random() * Math.PI * 2,
  };
}
