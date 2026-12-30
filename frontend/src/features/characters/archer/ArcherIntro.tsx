"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { CubicBezierCurve3, Quaternion, Vector3, type Group, type Mesh, type Object3D } from "three";
import type { ShotBeats } from "..";
import type { Acting } from "../core/acting";
import { useAge } from "@/features/shared/three/useAge";
import { findBone } from "../core/bones";
import { placeInWorld } from "../core/worldPlacement";
import { useGlowMaterial } from "../shared/additive";
import { clamp01 } from "../shared/easing";
import { ARROW_SCALE } from "./DrawnBow";
import { ARROW_LENGTH, LightArrow, useArrowMaterials } from "./lightArrow";
import { useGlowColor } from "../shared/glowColor";

/** Seconds for the arrow to fly up and burst, and for the burst to spread. */
const FLIGHT_SECONDS = 0.8;
const BURST_SECONDS = 0.6;
/** The ring of arrows raining round her: how many, how far out, how high from and how long each falls. */
const RING_ARROWS = 12;
const RING_RADIUS = 0.42;
const RAIN_HEIGHT = 2.2;
const RAIN_SECONDS = 0.22;
const RAIN_STAGGER = 0.035;
/** The ring of arrows stays stuck this long after the burst (past the intro's end), then fades this long. */
const RING_HOLD = 4;
const RING_FADE = 1.2;

const scratch = {
  left: new Vector3(),
  right: new Vector3(),
  aim: new Vector3(),
  floor: new Vector3(),
  point: new Vector3(),
  quaternion: new Quaternion(),
  down: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI),
  hips: new Vector3(),
};
const UP = new Vector3(0, 1, 0);

/** Where her entrance's arrow goes (DrawnBow looses it): up over her, bursting into a ring of arrows round her. */
export function ArcherIntro({
  figure,
  size,
  color,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  color: string;
  beats: ShotBeats;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const flying = useRef<Group>(null);
  const burst = useRef<Mesh>(null);
  const ring = useRef<(Group | null)[]>([]);
  const glow = useGlowColor(color, 2.4);
  const arrows = useArrowMaterials();
  const ringArrows = useArrowMaterials();
  const burstMaterial = useGlowMaterial(glow);
  const hands = useMemo(
    () => ({
      left: findBone(figure, "LeftHand"),
      right: findBone(figure, "RightHand"),
      hips: findBone(figure, "Hips"),
    }),
    [figure],
  );
  const age = useAge();
  /** Where and which way the arrow left the bow; where its flight ends, over her. */
  const shot = useRef<{ from: Vector3; aim: Vector3; curve: CubicBezierCurve3 } | null>(null);

  useFrame(({ clock }) => {
    const group = root.current;
    const { left, right, hips } = hands;
    if (!group || !left || !right || !hips) return;
    const t = age(clock.elapsedTime);

    left.getWorldPosition(scratch.left);
    right.getWorldPosition(scratch.right);
    hips.getWorldPosition(scratch.hips);
    // She aims from her drawing hand through the bow hand.
    scratch.aim.subVectors(scratch.left, scratch.right).normalize();

    // Loosed: off the way she aims, then curling up into the sky above her.
    if (acting.current?.clip === "intro" && t >= beats.releaseSeconds && !shot.current) {
      const from = scratch.right.clone();
      const aim = scratch.aim.clone();
      const over = scratch.hips.clone().addScaledVector(UP, size * 2.6);
      const curve = new CubicBezierCurve3(
        from,
        from.clone().addScaledVector(aim, size * 0.9),
        from
          .clone()
          .addScaledVector(aim, size * 0.7)
          .addScaledVector(UP, size * 1.6),
        over,
      );
      shot.current = { from, aim, curve };
    }
    const flight = shot.current ? (t - beats.releaseSeconds) / FLIGHT_SECONDS : -1;
    if (flying.current) {
      flying.current.visible = flight >= 0 && flight < 1;
      if (shot.current && flying.current.visible) {
        const eased = 1 - (1 - flight) ** 1.6;
        const at = shot.current.curve.getPointAt(Math.min(1, eased));
        const heading = shot.current.curve.getTangentAt(Math.min(1, eased)).normalize();
        scratch.quaternion.setFromUnitVectors(UP, heading);
        placeInWorld(flying.current, group, at, size * ARROW_SCALE, scratch.quaternion);
      }
    }

    // The burst high above her, then the ring of arrows raining down round her.
    const sinceBurst = t - beats.releaseSeconds - FLIGHT_SECONDS;
    if (burst.current && shot.current) {
      const spread = clamp01(sinceBurst / BURST_SECONDS);
      burst.current.visible = sinceBurst >= 0 && spread < 1;
      scratch.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
      placeInWorld(
        burst.current,
        group,
        shot.current.curve.getPointAt(1),
        size * (0.15 + spread * 0.7),
        scratch.quaternion,
      );
      burstMaterial.setValues({ opacity: 1 - spread });
    }
    // The ring outlasts the intro: it stays stuck round her a while, then fades on its own.
    const ringFade = 1 - clamp01((sinceBurst - RING_HOLD) / RING_FADE);
    ringArrows.fade(ringFade);
    // Another clip asked for: they don't stand in the way of it.
    if (acting.current && acting.current.clip !== "intro") shot.current = null;
    ring.current.forEach((arrow, index) => {
      if (!arrow) return;
      const start = sinceBurst - 0.1 - index * RAIN_STAGGER;
      arrow.visible = shot.current !== null && start >= 0 && ringFade > 0.01;
      if (!arrow.visible) return;
      const drop = Math.min(1, start / RAIN_SECONDS) ** 2;
      const angle = (index / RING_ARROWS) * Math.PI * 2;
      // The figure stands on the pedestal: its origin is at its feet.
      const floor = group.getWorldPosition(scratch.floor).y;
      scratch.point.set(
        scratch.hips.x + Math.cos(angle) * RING_RADIUS * size,
        floor + ARROW_LENGTH * ARROW_SCALE * size * 0.3 + RAIN_HEIGHT * size * (1 - drop),
        scratch.hips.z + Math.sin(angle) * RING_RADIUS * size,
      );
      // Point down, leaning a little outwards, as if it fell from above her.
      scratch.quaternion
        .copy(scratch.down)
        .premultiply(new Quaternion().setFromAxisAngle(new Vector3(-Math.sin(angle), 0, Math.cos(angle)), -0.2));
      placeInWorld(arrow, group, scratch.point, size * ARROW_SCALE, scratch.quaternion);
    });
  });

  return (
    <group ref={root}>
      <group ref={flying} visible={false}>
        <LightArrow materials={arrows} />
      </group>
      <mesh ref={burst} material={burstMaterial} visible={false}>
        <ringGeometry args={[0.8, 1, 48]} />
      </mesh>
      {Array.from({ length: RING_ARROWS }, (_, index) => (
        <group
          key={index}
          ref={(group) => {
            ring.current[index] = group;
          }}
          visible={false}
        >
          <LightArrow materials={ringArrows} />
        </group>
      ))}
    </group>
  );
}
