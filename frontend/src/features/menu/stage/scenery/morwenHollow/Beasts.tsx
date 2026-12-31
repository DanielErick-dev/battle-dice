"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { BEAST_EYES, preloadProps, Silk, useBeastRig } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { droppedAt, howling, snapAt } from "./calling";
import { FROG, SPIDER, WOLF } from "./layout";

preloadProps(["beastWolf", "beastSpider", "beastFrog"]);

/** The three beasts she calls in a match, at home. */
export function Beasts({ struck }: { struck: Struck }) {
  return (
    <>
      <Wolf struck={struck} />
      <Frog />
      <Spider struck={struck} />
    </>
  );
}

function Wolf({ struck }: { struck: Struck }) {
  const rig = useBeastRig("wolf");
  useFrame((_, delta) => {
    const howls = howling(struck());
    rig.play(howls ? "howl" : "idle", { once: howls, fade: 0.35 });
    rig.eyes(BEAST_EYES.hungry, delta);
    rig.update(delta);
  });
  return (
    <group position={[WOLF.x, 0, WOLF.z]} rotation-y={WOLF.turn} scale={WOLF.scale}>
      <primitive object={rig.model} />
    </group>
  );
}

/** It sits with its mouth open, and now and then takes a moth out of the air. */
function Frog() {
  const rig = useBeastRig("frog");
  useFrame(({ clock }, delta) => {
    const snap = snapAt(clock.elapsedTime);
    rig.play(snap === null ? "idle" : "tongue", { once: snap !== null }, snap);
    rig.eyes(BEAST_EYES.frog, delta);
    rig.update(delta);
  });
  return (
    <group position={[FROG.x, 0, FROG.z]} rotation-y={FROG.turn} scale={FROG.scale}>
      <primitive object={rig.model} />
    </group>
  );
}

const THREAD = { sag: 0, threads: 1, spread: 0, thickness: 0.004 };

/** It waits up among the boughs, and lets itself down on a thread when she calls. */
function Spider({ struck }: { struck: Struck }) {
  const rig = useBeastRig("spider");
  const root = useRef<Group>(null);
  const silk = useMemo(() => new Silk(), []);
  useEffect(() => () => silk.dispose(), [silk]);
  const [branch, back] = useMemo(() => [new Vector3(SPIDER.x, SPIDER.branch, SPIDER.z), new Vector3()], []);
  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const t = clock.elapsedTime;
    const { x, z, from, to, turn, scale } = SPIDER;
    root.current.position.set(
      x + 0.03 * Math.sin(t * 0.9),
      from + (to - from) * droppedAt(struck()) + 0.02 * Math.sin(t * 1.6),
      z,
    );
    root.current.rotation.y = turn + 0.5 * Math.sin(t * 0.45);
    rig.play("hang");
    rig.eyes(BEAST_EYES.spider, delta);
    rig.update(delta);
    silk.begin();
    silk.thread(branch, back.copy(root.current.position).setY(root.current.position.y + 1.2 * scale), THREAD, t);
    silk.end();
  });
  return (
    <>
      <group ref={root} scale={SPIDER.scale}>
        <primitive object={rig.model} />
      </group>
      <primitive object={silk.lines} />
    </>
  );
}
