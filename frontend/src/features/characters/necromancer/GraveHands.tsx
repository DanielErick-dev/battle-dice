"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, type Group, type Vector3 } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { fadingMaterial, Prop, usePropMesh } from "../core/props";
import { easeOutBack, ramp, smoothstep } from "../shared/easing";
import { Puffs } from "../shared/puffs";
import { DEAD_MS } from "./deadTiming";
import { DUST_DARK, DUST_LIT } from "./graveLook";
import { GraveBurst } from "./GraveBurst";

/** In the world: a hand as tall as their chest, how far out it breaks the ground and how close it shuts. */
const HAND = 2.7;
const OPEN = 1.15;
const SHUT = 0.62;
/** Round them, in turns: two at the sides and a smaller one behind. */
const GRIPS = [
  { turn: 0.25, size: 1, after: 0 },
  { turn: 0.75, size: 1, after: 0.09 },
  { turn: 0.5, size: 0.8, after: 0.18 },
] as const;
const RISE_SECONDS = 0.4;
const CLUTCH_AT = 0.55;
const CLUTCH_SECONDS = 0.2;
const LET_GO_SECONDS = 0.4;
/** Standing still this long after the drag, they have been let go. */
const STILL_SECONDS = 0.18;
const SOIL_PUFFS = 8;
const BONE = new Color(1.7, 1.3, 1.05);

/** Three hands of bone breaking out of the road round someone, shutting on them and hauling them off through the earth. */
export function GraveHands({ playerId, figures }: { playerId: string; figures: ReadonlyMap<string, Vector3> }) {
  const hands = useRef<(Group | null)[]>([]);
  const age = useAge();
  const { geometry, material } = usePropMesh("skeletalHand");
  const bone = useMemo(() => {
    const made = fadingMaterial(material);
    made.color.multiply(BONE);
    return made;
  }, [material]);
  const soil = useMemo(() => new Puffs(SOIL_PUFFS, DUST_LIT, DUST_DARK), []);
  useEffect(
    () => () => {
      bone.dispose();
      soil.dispose();
    },
    [bone, soil],
  );
  const pull = useRef({ x: NaN, z: NaN, way: 0, still: 0, moved: false, gone: 0 });

  useFrame(({ clock }, delta) => {
    const at = figures.get(playerId);
    if (!at) return;
    const t = age(clock.elapsedTime);
    const state = pull.current;
    const [dx, dz] = [at.x - state.x, at.z - state.z];
    const going = Math.hypot(dx, dz) > 0.25 * delta;
    if (going) {
      state.way = Math.atan2(dx, dz);
      if (t > DEAD_MS.hands / 1000 - 0.1) state.moved = true;
    }
    state.still = going ? 0 : state.still + delta;
    [state.x, state.z] = [at.x, at.z];
    if (state.moved && state.still > STILL_SECONDS) state.gone = Math.min(1, state.gone + delta / LET_GO_SECONDS);

    GRIPS.forEach(({ turn, size, after }, index) => {
      const hand = hands.current[index];
      if (!hand) return;
      const up = easeOutBack(ramp(t, after, RISE_SECONDS)) * (1 - smoothstep(state.gone));
      const shut = smoothstep(ramp(t, CLUTCH_AT + after, CLUTCH_SECONDS)) * (1 - state.gone);
      const angle = state.way + turn * Math.PI * 2;
      const out = (OPEN + (SHUT - OPEN) * shut) * (0.85 + 0.15 * size);
      hand.visible = up > 0.01;
      hand.position.set(at.x + Math.sin(angle) * out, at.y - (1 - up) * HAND * size, at.z + Math.cos(angle) * out);
      // The palm towards them, bent over them as it shuts; trembling with the strain of the pull.
      const strain = going ? Math.sin(t * 41 + index * 2) * 0.05 : Math.sin(t * 3 + index) * 0.03;
      hand.rotation.set(0.12 + shut * 0.42 + strain, angle + Math.PI, strain, "YXZ");
      hand.scale.setScalar(size);
    });
    for (let index = 0; index < SOIL_PUFFS; index++) {
      const life = (t * 1.9 + index / SOIL_PUFFS) % 1;
      const behind = life * 1.5;
      soil.set(
        index,
        at.x - Math.sin(state.way) * behind + Math.sin(index * 2.4) * 0.5,
        at.y + 0.15 + life * 0.5,
        at.z - Math.cos(state.way) * behind + Math.cos(index * 2.4) * 0.5,
        0.7 + life,
        going && state.moved ? 0.55 * (1 - life) : 0,
      );
    }
    soil.commit(clock.elapsedTime);
  });

  const here = figures.get(playerId);
  return (
    <>
      {GRIPS.map(({ size }, index) => (
        <group key={index} ref={(group) => void (hands.current[index] = group)} visible={false}>
          <Prop geometry={geometry} material={bone} height={HAND * size} standing />
        </group>
      ))}
      <primitive object={soil.mesh} />
      {here && <GraveBurst at={[here.x, here.y, here.z]} size={1.1} bones={3} />}
    </>
  );
}
