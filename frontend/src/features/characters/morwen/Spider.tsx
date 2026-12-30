"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Vector3, type Group } from "three";
import { FIGURE_HEIGHT } from "../core/figure";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { useAge } from "@/features/shared/three/useAge";
import { approach, ramp } from "../shared/easing";
import { placeOf, type BeastAct, type Figures, type Spot } from "./beastAct";
import { EYES, useBeastRig } from "./beastRig";
import { BEAST_SCALE, CUB_SCALE } from "./beastScale";
import { BeastShadow } from "./BeastShadow";
import { createProwler, detour, facingTo, prowl, type Crossing } from "./prowl";
import { Silk, type Strand } from "./strands";

const DROP_HEIGHT = 11;
const DROP_SECONDS = 1.5;
/** After it lands, its thread shoots out to its prey. */
const SPIN_SECONDS = 0.6;
const PULL_SECONDS = 1.7;
const WALK = 4;
const TETHER: Strand = { sag: 0.35, threads: 3, spread: 0.55, thickness: 0.018 };
const BOND: Strand = { sag: 0.3, threads: 4, spread: 0.95, thickness: 0.02 };
const LINE: Strand = { sag: 0, threads: 1, spread: 0, thickness: 0.024 };
const goal = new Vector3();
const watch = new Vector3();
const mouth = new Vector3();
const above = new Vector3();

interface SpiderProps {
  stand: Spot | null;
  /** Everyone its thread holds, with their tiles. */
  held: readonly { id: string; tile: Spot }[];
  figures: Figures;
  act: BeastAct | null;
  cub?: boolean;
  crossing: Crossing;
}

/** Morwen's spider: down on a thread, weaving beside the road between those it holds, hauling them back. */
export function Spider({ stand, held, figures, act, cub = false, crossing }: SpiderProps) {
  const rig = useBeastRig("spider");
  const root = useRef<Group>(null);
  const prowler = useRef(createProwler());
  const silk = useMemo(() => new Silk(), []);
  useEffect(() => () => silk.dispose(), [silk]);
  const [clock] = useState(triggerClock);
  const born = useAge();
  const taut = useRef(0);
  const way = useRef({ x: 0, z: 0, lift: 0 });
  const size = BEAST_SCALE.spider * (cub ? CUB_SCALE : 1);
  const chests = useMemo(() => held.map(() => new Vector3()), [held]);

  useFrame(({ clock: { elapsedTime } }, frame) => {
    const node = root.current;
    if (!node) return;
    const beast = prowler.current;
    const delta = Math.min(frame, 0.05);
    const life = born(elapsedTime);
    const age = clock.age(act?.id ?? null, elapsedTime);
    if (stand) goal.set(...stand);
    else goal.copy(beast.at);
    watch.set(0, 0, 0);
    held.forEach(({ id, tile }, index) => {
      const chest = chests[index];
      if (chest) watch.add(placeOf(chest, figures, id, tile));
    });
    if (held.length > 0) watch.divideScalar(held.length);
    else watch.copy(goal).setZ(goal.z + 1);
    if (!beast.placed) {
      beast.placed = true;
      beast.at.copy(goal);
      beast.yaw = facingTo(goal, watch);
    }

    const leaving = act?.act === "leave" ? ramp(age, 0.15, 0.95) ** 2 : 0;
    const falling = 1 - ramp(life, 0, DROP_SECONDS);
    // Let down fast, checked just off the ground.
    const lift = (falling ** 1.6 + leaving) * DROP_HEIGHT;
    const pulling = (act?.act === "attack" || act?.act === "pull") && age < PULL_SECONDS;
    if (lift > 0.05) rig.play("hang", { speed: 1.4 });
    else {
      const far = beast.at.distanceTo(goal);
      const moving = prowl(beast, goal, watch, Math.max(WALK, far / 1.1), delta);
      if (moving) {
        // It keeps its eyes on them, sidling along.
        rig.play("walk", { speed: Math.min(2.4, 0.5 + beast.pace / WALK) });
      } else if (pulling) rig.play("attack", { once: true, speed: 1.05, fade: 0.12 }, act?.id);
      else rig.play("idle");
    }
    taut.current = approach(taut.current, pulling ? 1 : 0, 7, delta);
    rig.eyes(EYES.spider, delta);
    rig.update(delta);
    const over = detour(way.current, beast.at, crossing, delta);
    node.position.set(beast.at.x + over.x, beast.at.y + over.lift + lift, beast.at.z + over.z);
    node.rotation.y = beast.yaw;

    silk.begin();
    if (lift > 0.05) {
      above.copy(node.position).setY(beast.at.y + DROP_HEIGHT + 4);
      silk.thread(above, mouth.copy(node.position).setY(node.position.y + 1.2 * size), LINE, elapsedTime);
    }
    const spun = ramp(life, DROP_SECONDS, SPIN_SECONDS) * (1 - Math.min(1, leaving * 6));
    if (spun > 0) {
      mouth
        .set(Math.sin(beast.yaw), 0, Math.cos(beast.yaw))
        .multiplyScalar(1.1 * size)
        .add(node.position);
      mouth.y += 0.95 * size;
      const slack = 1 - taut.current;
      chests.forEach((chest, index) => {
        silk.wrap(chest, FIGURE_HEIGHT, index * 7 + 1, spun);
        chest.y += FIGURE_HEIGHT * 0.42;
        silk.thread(mouth, chest, { ...TETHER, sag: TETHER.sag * slack }, elapsedTime, spun);
      });
      const [first, second] = chests;
      if (!cub && first && second) silk.thread(first, second, { ...BOND, sag: BOND.sag * slack }, elapsedTime, spun);
    }
    silk.end();
  });

  return (
    <>
      <group ref={root} scale={size}>
        <primitive object={rig.model} />
        <BeastShadow size={4.6} />
      </group>
      <primitive object={silk.lines} />
      <primitive object={silk.loops} />
    </>
  );
}
