"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshStandardMaterial, Vector3, type Group, type Object3D } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { boundLoosely } from "@/features/shared/three/looseBounds";
import { PROPS, PROP_HEIGHT } from "../core/props";
import { FIGURE_HEIGHT } from "../core/figure";
import { useDisposables } from "../shared/disposal";
import { SURGE_SECONDS } from "./VoidSurge";
import { wraithTrack } from "./wraithTrack";
import { rigBone, turnInFigure, X, Y, Z, type RigBone } from "@/features/shared/three/rig";
import { WRAITH_BONES } from "./wraithBones";

/** Seconds a wander leg lasts, and of each cycle the Void shows for (it only now and then comes out). */
const WANDER_SECONDS = 6;
const CYCLE_SECONDS = 26;
const SHOWN_SECONDS = 11;
/** The wraith looms well over the figures, its tail drifting this high off the ground. */
const WRAITH_HEIGHT = FIGURE_HEIGHT * 1.7;
const TAIL_CLEARANCE = 0.4;
/** Its starry hide glows a little from within (the texture's own stars and veins). */
const INNER_GLOW = "#a78bfa";
const MOTES = "#8b5cf6";

interface WraithRig {
  spine: RigBone[];
  neck: RigBone | null;
  head: RigBone | null;
  sides: { sign: number; upper: RigBone | null; fore: RigBone | null; claws: RigBone[][] }[];
  spikes: RigBone[];
  tail: RigBone[];
  /** Every bone above, to reset to rest each frame. */
  all: RigBone[];
}

interface VoidWraithProps {
  /** Tiles it drifts between. */
  roam: readonly Vec3[];
  /** Zarek's latest call: a fresh id sends it rushing to `at` for as long as the rift takes. */
  call: { id: number; at: Vec3 } | null;
}

/** Rigged by Meshy, no clips: it drifts, breathes, looks round, trails its tail and reaches with its claws in code. */
export function VoidWraith({ roam, call }: VoidWraithProps) {
  const { scene } = useGLTF(PROPS.voidWraith);
  const { model, materials, rig } = useMemo(() => {
    const model = cloneSkinned(scene);
    const materials: MeshStandardMaterial[] = [];
    model.traverse((node) => {
      if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
      const material = node.material.clone();
      material.transparent = true;
      material.emissive = new Color(INNER_GLOW);
      material.emissiveMap = material.map;
      material.emissiveIntensity = 0.45;
      node.material = material;
      materials.push(material);
      node.castShadow = false;
      boundLoosely(node);
    });
    const bone = (name: string) => rigBone(model, name);
    const list = (names: readonly string[]) => names.map(bone).filter((found): found is RigBone => found !== null);
    const sides = (["right", "left"] as const).map((side) => ({
      sign: side === "right" ? 1 : -1,
      upper: bone(WRAITH_BONES.upperArms[side]),
      fore: bone(WRAITH_BONES.forearms[side]),
      claws: WRAITH_BONES.claws[side].map(list),
    }));
    const spine = list(WRAITH_BONES.spine);
    const neck = bone(WRAITH_BONES.neck);
    const head = bone(WRAITH_BONES.head);
    const spikes = list(WRAITH_BONES.spikes);
    const tail = list(WRAITH_BONES.tail);
    const limbs = sides.flatMap((side) => [side.upper, side.fore, ...side.claws.flat()]);
    const all = [...spine, neck, head, ...spikes, ...tail, ...limbs].filter((part): part is RigBone => part !== null);
    const rig: WraithRig = { spine, neck, head, sides, spikes, tail, all };
    return { model, materials, rig };
  }, [scene]);
  useDisposables(materials);

  const body = useRef<Group>(null);
  const answered = useRef<{ id: number; at: number } | null>(null);
  const at = useMemo(() => new Vector3(), []);
  const placed = useRef(false);
  const goal = useMemo(() => new Vector3(), []);
  const shown = useRef(0);
  const leg = useRef(-1);
  const heading = useRef(0);
  /** 0 drifting, 1 reaching out with both claws (rushing to a rift). */
  const reach = useRef(0);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    if (!placed.current && roam[0]) {
      at.set(...roam[0]);
      placed.current = true;
    }
    if (call && call.id !== answered.current?.id) answered.current = { id: call.id, at: time };
    const summoned = call && answered.current && time - answered.current.at < SURGE_SECONDS + 0.4 ? call.at : null;
    const legIndex = Math.floor(time / WANDER_SECONDS);
    if (!summoned && legIndex !== leg.current && roam.length > 0) {
      leg.current = legIndex;
      // A pseudo-random tile each leg, the same for every client at the same time.
      const pick = roam[Math.floor(Math.abs(Math.sin(legIndex * 12.9898) * 43758.5453) % roam.length)];
      if (pick) goal.set(pick[0], pick[1], pick[2]);
    }
    if (summoned) goal.set(summoned[0], summoned[1], summoned[2]);
    const dx = goal.x - at.x;
    const dz = goal.z - at.z;
    at.lerp(goal, Math.min(1, delta * (summoned ? 4 : 0.35)));

    const phase = time % CYCLE_SECONDS;
    const roaming = phase < SHOWN_SECONDS ? Math.min(1, phase / 2, (SHOWN_SECONDS - phase) / 2) : 0;
    const target = summoned ? 1 : roaming;
    shown.current += (target - shown.current) * Math.min(1, delta * 3);
    for (const material of materials) fadeTo(material, shown.current);
    reach.current += ((summoned ? 1 : 0) - reach.current) * Math.min(1, delta * 5);

    const node = body.current;
    if (!node) return;
    node.visible = shown.current > 0.02;
    const travel = Math.hypot(dx, dz);
    // The short way round: from 170° to -170° it turns 20°, not 340°.
    const turn = Math.atan2(
      Math.sin(Math.atan2(dx, dz) - heading.current),
      Math.cos(Math.atan2(dx, dz) - heading.current),
    );
    if (travel > 0.05) heading.current += turn * Math.min(1, delta * 2);
    node.position.set(at.x, at.y + TAIL_CLEARANCE + Math.sin(time * 1.3) * 0.12, at.z);
    wraithTrack.position.set(at.x, at.y, at.z);
    wraithTrack.shown = node.visible;
    node.rotation.set(Math.min(0.25, travel * 0.04), heading.current, Math.sin(time * 0.9) * 0.06, "YXZ");
    if (node.visible) poseWraith(model, rig, time, travel, reach.current);
  });

  return (
    <group ref={body}>
      <primitive object={model} scale={WRAITH_HEIGHT / PROP_HEIGHT} />
      <Sparkles
        count={36}
        scale={[WRAITH_HEIGHT * 0.7, WRAITH_HEIGHT, WRAITH_HEIGHT * 0.7]}
        position-y={WRAITH_HEIGHT * 0.4}
        size={4}
        speed={0.6}
        color={MOTES}
      />
    </group>
  );
}

/** From rest every frame: the body first, then the limbs hanging off it; `out` is how far it reaches (0 to 1). */
function poseWraith(model: Object3D, rig: WraithRig, time: number, travel: number, out: number) {
  for (const part of rig.all) part.bone.quaternion.copy(part.rest);

  // Breathing, and hunched forward over its reach.
  rig.spine.forEach((part, index) =>
    turnInFigure(model, part, X, Math.sin(time * 1.2 - index * 0.4) * 0.035 + out * 0.12),
  );
  // It looks round slowly, or straight down at the rift it was called to.
  if (rig.neck) turnInFigure(model, rig.neck, Y, Math.sin(time * 0.37) * 0.3 * (1 - out));
  if (rig.head) {
    turnInFigure(model, rig.head, Y, Math.sin(time * 0.53 + 1) * 0.25 * (1 - out));
    turnInFigure(model, rig.head, X, Math.sin(time * 0.8) * 0.06 + out * 0.35);
  }
  rig.spikes.forEach((part, index) => turnInFigure(model, part, Z, Math.sin(time * 2.3 + index * 2) * 0.08));
  for (const side of rig.sides) {
    const sway = Math.sin(time * 0.8 + side.sign) * 0.14;
    // Arms hang and drift; called, both claws reach out ahead.
    if (side.upper) {
      turnInFigure(model, side.upper, X, sway * (1 - out) - out * 1.05);
      turnInFigure(model, side.upper, Z, side.sign * (0.06 + Math.sin(time * 0.6 + side.sign) * 0.05));
    }
    if (side.fore) turnInFigure(model, side.fore, X, Math.sin(time * 0.8 + side.sign + 0.6) * 0.12 - out * 0.35);
    // The claws flex slowly, then splay wide open as it reaches.
    const flex = (Math.sin(time * 1.1 + side.sign * 1.3) * 0.5 + 0.5) * 0.35 * (1 - out) - out * 0.2;
    side.claws.forEach((finger, index) =>
      finger.forEach((joint) => turnInFigure(model, joint, X, flex + Math.sin(time * 1.7 + index) * 0.04)),
    );
  }
  // The tail ripples, more the faster it drifts.
  const lash = 0.12 + Math.min(0.15, travel * 0.03);
  rig.tail.forEach((part, index) => {
    turnInFigure(model, part, Z, Math.sin(time * 1.6 - index * 0.8) * lash);
    turnInFigure(model, part, X, Math.sin(time * 1.1 - index * 0.7) * lash * 0.6);
  });
}

function fadeTo(material: MeshStandardMaterial, opacity: number): void {
  material.opacity = opacity;
}
