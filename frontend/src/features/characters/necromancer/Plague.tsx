"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, Color, Vector3, type BufferGeometry, type Points } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { AdditiveMaterial } from "../shared/additive";
import { useDisposable } from "../shared/disposal";
import { clamp01, ramp, smoothstep } from "../shared/easing";
import { jitter } from "../shared/hash";
import { pointsGeometry } from "../shared/pointsGeometry";
import { Puffs } from "../shared/puffs";
import { useSoftDisc } from "../shared/softDisc";
import { DEAD_MS } from "./deadTiming";
import { PLAGUE_DARK, PLAGUE_LIT } from "./graveLook";

const FUMES = 11;
const FUME_SECONDS = 2.6;
const FLIES = 14;

/** What the sick carry about: green fumes off their skin and flies round their head. In the effects' units (1.9 tall). */
export function PlagueFumes() {
  const fumes = useMemo(() => new Puffs(FUMES, PLAGUE_LIT, PLAGUE_DARK), []);
  useEffect(() => () => fumes.dispose(), [fumes]);
  const flies = useRef<Points<BufferGeometry>>(null);
  const swarm = useDisposable(useMemo(() => pointsGeometry(FLIES), []));
  const disc = useSoftDisc();
  const age = useAge();

  useFrame(({ clock: { elapsedTime: now } }) => {
    const shown = smoothstep(Math.min(1, age(now)));
    for (let index = 0; index < FUMES; index++) {
      const life = (now / FUME_SECONDS + index / FUMES) % 1;
      const turn = jitter(index, 3) * Math.PI * 2 + life * 1.6;
      const out = 0.28 + life * 0.22;
      fumes.set(
        index,
        Math.sin(turn) * out,
        0.25 + ((index * 0.37) % 1) * 0.9 + life * 0.8,
        Math.cos(turn) * out,
        0.4 + life * 0.55,
        shown * Math.sin(Math.PI * life) * 0.5,
      );
    }
    fumes.commit(now);
    const place = flies.current?.geometry.getAttribute("position") as BufferAttribute | undefined;
    if (!place) return;
    for (let fly = 0; fly < FLIES; fly++) {
      const pace = 1.7 + (fly % 5) * 0.55;
      const turn = now * pace * (fly % 2 ? 1 : -1) + fly * 1.9;
      const out = 0.3 + 0.16 * Math.sin(now * 2.3 + fly * 3.1);
      place.setXYZ(
        fly,
        Math.sin(turn) * out,
        1.45 + 0.32 * Math.sin(now * 1.9 + fly * 1.3) + 0.03 * Math.sin(now * 31 + fly),
        Math.cos(turn) * out,
      );
    }
    place.needsUpdate = true;
  });

  return (
    <>
      <primitive object={fumes.mesh} />
      <points ref={flies} geometry={swarm} frustumCulled={false}>
        <pointsMaterial color="#0b0d05" size={0.07} sizeAttenuation />
      </points>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} renderOrder={1}>
        <planeGeometry args={[1.7, 1.7]} />
        <AdditiveMaterial map={disc} color={PLAGUE_LIT} opacity={0.22} />
      </mesh>
    </>
  );
}

const STREAM = 34;
const FLIGHT_SECONDS = 0.85;
const LEAVES_OVER = (DEAD_MS.plague / 1000) * 0.45;
/** Out of the mouth, and onto the chest. */
const MOUTH = 2.55;
const CHEST = 1.6;
const from = new Vector3();
const to = new Vector3();
const side = new Vector3();
const BREATH_LIT = new Color("#b6d640");

/** The Plague breathed across from one to the other: a rolling green cloud that swallows whoever it reaches. */
export function PlagueBreath(props: { from: string; to: string; figures: ReadonlyMap<string, Vector3> }) {
  const { figures } = props;
  const cloud = useMemo(() => new Puffs(STREAM, BREATH_LIT, PLAGUE_DARK), []);
  useEffect(() => () => cloud.dispose(), [cloud]);
  const age = useAge();

  useFrame(({ clock: { elapsedTime: now } }) => {
    const [source, target] = [figures.get(props.from), figures.get(props.to)];
    if (!source || !target) return;
    from.copy(source).setY(source.y + MOUTH);
    to.copy(target).setY(target.y + CHEST);
    side.set(to.z - from.z, 0, from.x - to.x).normalize();
    const t = age(now);
    for (let index = 0; index < STREAM; index++) {
      const leaves = (index / STREAM) * LEAVES_OVER;
      const way = clamp01((t - leaves) / FLIGHT_SECONDS);
      const wraps = ramp(t, leaves + FLIGHT_SECONDS, 0.5);
      const swing = jitter(index, 1) - 0.5;
      const turn = jitter(index, 2) * Math.PI * 2 + wraps * 2.5;
      const open = Math.sin(Math.PI * way) * 0.5 + 0.1;
      const reach = way ** 1.3;
      cloud.set(
        index,
        from.x + (to.x - from.x) * reach + side.x * swing * open * 2 + Math.sin(turn) * wraps * 0.9,
        from.y +
          (to.y - from.y) * reach +
          Math.sin(Math.PI * way) * 0.35 +
          (jitter(index, 4) - 0.5) * (open + wraps * 2),
        from.z + (to.z - from.z) * reach + side.z * swing * open * 2 + Math.cos(turn) * wraps * 0.9,
        0.35 + way * 1.1 + wraps * 0.5,
        t < leaves ? 0 : Math.min(1, (t - leaves) * 9) * (1 - wraps) * 0.72,
      );
    }
    cloud.commit(now);
  });

  return <primitive object={cloud.mesh} />;
}
