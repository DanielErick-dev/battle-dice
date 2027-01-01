"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { AdditiveBlending, Mesh, SkinnedMesh, Vector3, type Group, type Object3D, type Sprite } from "three";
import type { FrogFire } from "@/game/domain/characters/morwen/types";
import { createFlameMaterial, createFlames, setUniforms } from "../akane/flameShader";
import { BlackFire } from "../kage/BlackFire";
import { useDisposable } from "../shared/disposal";
import { jitter } from "../shared/hash";
import { useSoftDisc } from "../shared/softDisc";

/** Flames over its back, head and legs, and how far apart their roots are picked. */
const FLAMES = 17;
/** Roots start this far up the body: nothing burns on the belly it sits on. */
const LOWEST = 0.28;
const GLOW: Record<FrogFire, string> = { scarlet: "#ff6a1a", black: "#7a0a10" };

export interface Blaze {
  /** How hard it burns: 0 out, 1 ablaze, over 1 flaring up. */
  power: number;
  /** How far the flames have been torn up off the body, 0 to 1. */
  torn: number;
}

/**
 * Fire rooted in the frog's own skin: points spread over the back of its body, flames standing up from each. Mounted
 * unlit with the frog, both fires at once: mounting them as it catches would hide it while they compile.
 */
export function FrogBlaze({ model, fire, blaze }: { model: Object3D; fire: FrogFire | null; blaze: RefObject<Blaze> }) {
  const roots = useMemo(() => skinPoints(model, FLAMES), [model]);
  const black = useMemo(() => roots.map(toBlack), [roots]);
  const group = useRef<Group>(null);
  const glow = useRef<Sprite>(null);
  const power = useRef(0);
  const disc = useSoftDisc();
  const trunk = useMemo(() => trackBody(model), [model]);
  useFrame(({ clock }) => {
    const node = group.current;
    if (!node) return;
    const { power: hard, torn } = blaze.current;
    power.current = hard * (1 - torn * torn);
    node.visible = fire !== null && power.current > 0.02;
    if (!node.visible) return;
    trunk(node.position);
    // Torn off, the fire is wrung into a rope as it goes up.
    node.position.y += torn * 1.5;
    node.rotation.y = torn * torn * 7;
    node.scale.set(1 - torn * 0.72, 1 + torn * 0.9, 1 - torn * 0.72);
    if (!glow.current) return;
    const flicker = 1 + Math.sin(clock.elapsedTime * 13) * 0.06 + Math.sin(clock.elapsedTime * 7.3) * 0.08;
    glow.current.material.opacity = (fire === "scarlet" ? 0.34 : 0.3) * Math.min(1.3, power.current) * flicker;
  });
  return (
    <group ref={group} visible={false}>
      <sprite ref={glow} position-y={1} scale={4.6}>
        <spriteMaterial
          map={disc}
          color={GLOW[fire ?? "black"]}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </sprite>
      <group visible={fire === "black"}>
        <BlackFire fires={black} power={power} renderOrder={3} />
      </group>
      <group visible={fire === "scarlet"}>
        <ScarletFlames roots={roots} power={power} />
      </group>
    </group>
  );
}

const toBlack = (at: Vector3, index: number) => ({
  at: [at.x, at.y - 0.12, at.z] as const,
  width: 0.95 + jitter(index, 1) * 0.6,
  height: 0.85 + jitter(index, 2) * 0.75,
});

function ScarletFlames({ roots, power }: { roots: readonly Vector3[]; power: RefObject<number> }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useDisposable(
    useMemo(
      () =>
        createFlames(
          roots.map((at, index) => ({
            at: [at.x, at.y - 0.1, at.z],
            width: 0.5 + jitter(index, 1) * 0.42 + at.y * 0.08,
            seed: jitter(index, 3),
            glow: 0.8 + jitter(index, 4) * 0.4,
          })),
        ),
      [roots],
    ),
  );
  const material = useDisposable(useMemo(() => createFlameMaterial(true), []));
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const hard = power.current;
    setUniforms(material, {
      uTime: clock.elapsedTime,
      uStretch: hard * 0.95 - 0.85,
      uGlow: 1.25 * Math.min(1, hard * 1.6),
    });
  });
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={3} />;
}

/** `count` points as far from each other as they go, over `model`'s skin as it stands now. */
function skinPoints(model: Object3D, count: number): Vector3[] {
  model.updateMatrixWorld(true);
  const inverse = model.matrixWorld.clone().invert();
  const points: Vector3[] = [];
  model.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    node.skeleton.update();
    const total = node.geometry.getAttribute("position").count;
    for (let index = 0; index < total; index += 11) {
      const point = node.getVertexPosition(index, new Vector3()).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
      points.push(point);
    }
  });
  const top = Math.max(...points.map(({ y }) => y));
  const skin = points.filter(({ y }) => y > top * LOWEST);
  const picked: Vector3[] = [];
  const nearest = skin.map(() => Infinity);
  let next = skin.reduce((best, { y }, index) => (y > (skin[best]?.y ?? 0) ? index : best), 0);
  while (picked.length < count && skin[next]) {
    const root = skin[next]!;
    picked.push(root);
    skin.forEach((point, index) => (nearest[index] = Math.min(nearest[index]!, point.distanceTo(root))));
    next = nearest.reduce((best, gap, index) => (gap > nearest[best]! ? index : best), 0);
  }
  return picked;
}

/** Writes how far the trunk has moved from where it was when the roots were picked, in `model`'s frame. */
function trackBody(model: Object3D): (out: Vector3) => void {
  const trunk = model.getObjectByName("body");
  if (!trunk) return (out) => void out.set(0, 0, 0);
  const place = (out: Vector3) => model.worldToLocal(trunk.getWorldPosition(out));
  const rest = place(new Vector3());
  return (out) => void place(out).sub(rest);
}
