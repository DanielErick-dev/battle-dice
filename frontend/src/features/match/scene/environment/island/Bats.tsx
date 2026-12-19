"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { PROPS } from "@/features/characters/core/props";
import { seededRandom } from "@/game/domain/core/random";
import type { IslandShape } from "./terrain";
import { bend, joint, useRigged, X, Z } from "@/features/shared/three/rig";

/** World size: a bat's wingspan (a figure is about 1.7). */
const BAT_SPAN = 0.95;
const BAT_COUNT = 5;
/** Bone names from the Meshy bind pose. */
const BAT = { shoulders: ["Bone_023", "Bone_027"], elbows: ["Bone_022", "Bone_026"], tail: "Bone_016" };

/** Bats circling over the mountains behind the trail's start, wings beating, never touching the ground. */
export function Bats({ shape }: { shape: IslandShape }) {
  const bats = useRigged(PROPS.islandBat, BAT_SPAN, "x", BAT_COUNT, false);
  const holders = useRef<(Group | null)[]>([]);
  const rigs = useMemo(
    () =>
      bats.map((bat, index) => {
        const random = seededRandom(7_331 + index);
        return {
          shoulders: BAT.shoulders.map((name) => joint(bat, name)),
          elbows: BAT.elbows.map((name) => joint(bat, name)),
          tail: joint(bat, BAT.tail),
          centre: new Vector3((random() * 2 - 1) * shape.halfWidth * 0.6, 0, shape.backZ - 5 - random() * 6),
          radius: 3 + random() * 5,
          height: 4 + random() * 4,
          speed: (0.35 + random() * 0.3) * (random() < 0.5 ? -1 : 1),
          phase: random() * Math.PI * 2,
          beat: 7 + random() * 3,
        };
      }),
    [bats, shape],
  );
  const ahead = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    rigs.forEach((rig, index) => {
      const holder = holders.current[index];
      if (!holder) return;
      // An uneven loop: the radius and height breathe so no two passes trace the same line.
      const at = (t: number, out: Vector3) => {
        const angle = rig.phase + t * rig.speed;
        const radius = rig.radius * (1 + Math.sin(t * 0.7 + rig.phase) * 0.25);
        return out.set(
          rig.centre.x + Math.cos(angle) * radius,
          rig.height + Math.sin(t * 1.3 + rig.phase) * 0.8,
          rig.centre.z + Math.sin(angle) * radius,
        );
      };
      at(time, holder.position);
      at(time + 0.1, ahead);
      holder.lookAt(ahead);
      // Banked into the turn.
      holder.rotateZ(-Math.sign(rig.speed) * 0.35);
      // Down fast, up slower: the wings rest raised in the model, so the beat swings them down from there.
      const cycle = (time * rig.beat + rig.phase) % 1;
      const down =
        cycle < 0.4 ? Math.sin((cycle / 0.4) * Math.PI * 0.5) : Math.cos(((cycle - 0.4) / 0.6) * Math.PI * 0.5);
      const sweep = down * 1.5;
      bend(rig.shoulders[0] ?? null, Z, sweep);
      bend(rig.shoulders[1] ?? null, Z, -sweep);
      // The forearm folds in on the way up.
      bend(rig.elbows[0] ?? null, Z, -(1 - down) * 0.35);
      bend(rig.elbows[1] ?? null, Z, (1 - down) * 0.35);
      bend(rig.tail, X, Math.sin(time * 3 + rig.phase) * 0.15);
    });
  });

  return (
    <>
      {bats.map((bat, index) => (
        <group key={index} ref={(node) => void (holders.current[index] = node)}>
          {/* The model faces +z, the way lookAt turns an object's +z. */}
          <primitive object={bat} />
        </group>
      ))}
    </>
  );
}
