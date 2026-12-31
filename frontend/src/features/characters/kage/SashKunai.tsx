"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Matrix4, Quaternion, Vector3, type Mesh, type Object3D } from "three";
import type { Acting } from "../core/acting";
import { useFittedProp } from "../core/props";

/** Model units (she stands 1.9). */
const LENGTH = 0.27;
/** The one she draws: in the middle, where her hand comes down. */
const DRAWN = 1;
/** From the wrist to the middle of the fist round the grip, and how far up the kunai that grip is (0: its tip). */
const FIST = 0.1;
const GRIP = 0.68;
/** Share of its swing a kunai keeps each 1/60 s. */
const GLIDE = 0.92;
const GRAVITY = 16;
/** Seconds to pass from the sash to the hand and back. */
const PASS = 0.12;
const DOWN = new Vector3(0, -1, 0);
/** How far the blade keeps off the cloth, whose strip of bones hangs right behind them. */
const OFF_CLOTH = 0.045;
const CLOTH = ["Coat_1_0", "Coat_1_1"] as const;

interface Hung {
  hook: Object3D;
  tip: Vector3;
  before: Vector3;
  started: boolean;
}

const bone = (figure: Object3D, name: string) => {
  let found: Object3D | null = null;
  figure.traverse((node) => {
    if (!found && node.name.endsWith(name)) found = node;
  });
  return found as Object3D | null;
};

const top = new Vector3();
const swing = new Vector3();
const ahead = new Vector3();
const away = new Vector3();
const across = new Vector3();
const palm = new Vector3();
const turn = new Quaternion();
const inverse = new Matrix4();
const figureTurn = new Quaternion();
const size = new Vector3();

/** Three kunai hung by their rings from her sash, swinging as she moves; in her gesture one goes to her right hand. */
export function SashKunai({
  figure,
  beats,
  acting,
}: {
  figure: Object3D;
  beats: { from: number; to: number };
  acting: RefObject<Acting | null>;
}) {
  const { geometry, material } = useFittedProp("kunai");
  const meshes = useRef<(Mesh | null)[]>([]);
  const lastStep = useRef(1 / 60);
  const rig = useMemo(() => {
    const hung = [0, 1, 2].flatMap((index): Hung[] => {
      const hook = bone(figure, `Sash_${index}`);
      return hook ? [{ hook, tip: new Vector3(), before: new Vector3(), started: false }] : [];
    });
    const hand = ["RightHand", "RightHandIndex1", "RightHandPinky1", "RightHandMiddle1"].map((name) =>
      bone(figure, name),
    );
    return { hung, hand, cloth: CLOTH.map((name) => bone(figure, name)) };
  }, [figure]);

  useFrame((_, delta) => {
    const step = Math.max(1 / 240, Math.min(delta, 1 / 30));
    const { clip, seconds } = acting.current ?? { clip: null, seconds: 0 };
    const held =
      clip === "signature" ? Math.max(0, Math.min(1, (seconds - beats.from) / PASS, (beats.to - seconds) / PASS)) : 0;
    figure.getWorldQuaternion(figureTurn);
    const unit = figure.getWorldScale(size).x;
    inverse.copy(figure.matrixWorld).invert();
    ahead.set(0, 0, 1).applyQuaternion(figureTurn);
    const [waist, thigh] = rig.cloth;
    let leant = 0;
    if (waist && thigh)
      leant = swing.subVectors(thigh.getWorldPosition(swing), waist.getWorldPosition(away)).normalize().dot(ahead);
    rig.hung.forEach((kunai, index) => {
      const mesh = meshes.current[index];
      if (!mesh) return;
      const { tip, before, hook } = kunai;
      hook.getWorldPosition(top);
      const length = LENGTH * unit;
      if (!kunai.started || tip.distanceTo(top) > length * 4) {
        tip.copy(top).addScaledVector(DOWN, length);
        before.copy(tip);
        kunai.started = true;
      }
      swing.subVectors(tip, before).multiplyScalar((step / lastStep.current) * GLIDE ** (step * 60));
      before.copy(tip);
      tip.add(swing).addScaledVector(DOWN, GRAVITY * unit * step * step);
      // Never into the coat behind them, however a knee lifts it.
      const depth = away.subVectors(tip, top).dot(ahead);
      const least = (Math.max(0, leant) * LENGTH + OFF_CLOTH) * unit;
      if (depth < least) tip.addScaledVector(ahead, least - depth);
      tip.sub(top).setLength(length).add(top);

      away.subVectors(tip, top).normalize();
      turn.setFromUnitVectors(DOWN, away);
      const [wrist, first, last, knuckles] = rig.hand;
      if (index === DRAWN && held > 0 && wrist && first && last && knuckles) {
        // Through the fist, its blade out on the thumb's side.
        wrist.getWorldPosition(swing);
        palm.subVectors(knuckles.getWorldPosition(palm), swing).normalize();
        across.subVectors(first.getWorldPosition(across), last.getWorldPosition(away)).normalize();
        away.copy(DOWN).applyQuaternion(turn).lerp(across, held).normalize();
        turn.setFromUnitVectors(DOWN, away);
        swing.addScaledVector(palm, FIST * unit).addScaledVector(away, -(1 - GRIP) * length);
        top.lerp(swing, held);
      }
      // Its own frame has the tip at 0 and the ring at 1.
      top.addScaledVector(away, length);
      mesh.position.copy(top.applyMatrix4(inverse));
      mesh.quaternion.copy(figureTurn).invert().multiply(turn);
    });
    lastStep.current = step;
  });

  return rig.hung.map((_, index) => (
    <mesh
      key={index}
      ref={(mesh) => {
        meshes.current[index] = mesh;
      }}
      geometry={geometry}
      material={material}
      scale={LENGTH}
      castShadow
    />
  ));
}
