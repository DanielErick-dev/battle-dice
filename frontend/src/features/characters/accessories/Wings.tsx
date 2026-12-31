"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, DoubleSide, Quaternion, Vector3, type Group, type Object3D } from "three";
import { readBone, unbindTurn } from "../core/bindTurn";
import { useBone } from "../core/bones";
import { PROP_HEIGHT, usePropMesh } from "../core/props";
import { useDisposable, useDisposables } from "../shared/disposal";
import { approach } from "../shared/easing";
import { splitDownTheMiddle } from "./splitWings";
import { WINGS, type WingsId, type WingsLook } from "./wingLooks";

/** How quickly the shown beat follows the wanted one (per second): smooth, yet keeping up with a hard beat. */
const SMOOTHING = 12;
/** How quickly the wings fold away (seated on a throne, they'd go through its back) and open again. */
const FOLD_RATE = 4;

/** A little lean back, so the wings fan out from the shoulder blades instead of standing upright. */
const LEANING = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.18);

/** Separate from the figure because Meshy's rig binds wings to the arms; split in two and beaten in code. */
export function Wings({
  figure,
  wings,
  folded,
  stroke,
  tips,
}: {
  figure: Object3D;
  wings: WingsId;
  folded?: RefObject<boolean>;
  /** Where they are in their beat when driven from outside (an entrance): 1 up and back, -1 down and forward; null beats on their own. */
  stroke?: RefObject<number | null>;
  /** Filled every frame with where the wing tips are, in world space (for what flies off them). */
  tips?: { left: Vector3; right: Vector3 };
}) {
  const look: WingsLook = WINGS[wings];
  const spine = useBone(figure, "Spine2");
  const { geometry, material } = usePropMesh(look.prop);
  const halves = useMemo(() => splitDownTheMiddle(geometry), [geometry]);
  const worn = useMemo(() => {
    const copy = material.clone();
    copy.side = DoubleSide;
    if (look.icy) {
      copy.transparent = true;
      copy.opacity = 0.85;
      copy.depthWrite = false;
      copy.emissive = new Color("#9be7ff");
      copy.emissiveMap = copy.map;
      copy.emissiveIntensity = 0.35;
    }
    return copy;
  }, [material, look.icy]);
  useDisposables(halves);
  useDisposable(worn);

  const root = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const unbind = useMemo(() => (spine ? unbindTurn(figure, spine) : null), [figure, spine]);
  const scratch = useMemo(() => ({ turn: new Quaternion(), lift: new Vector3() }), []);
  const offset = useMemo(() => new Vector3(...look.root), [look.root]);
  /** 0 spread, 1 folded away. */
  const fold = useRef(0);
  /** The beat as shown, eased towards where it should be, so nothing ever jumps (an entrance handing over to the idle beat). */
  const shown = useRef(0);

  useFrame(({ clock }, delta) => {
    if (!root.current || !spine || !unbind) return;
    fold.current = approach(fold.current, folded?.current ? 1 : 0, FOLD_RATE, delta);
    root.current.visible = fold.current < 0.98;
    root.current.scale.setScalar(Math.max(0.001, 1 - fold.current));
    // Turned with the back, or a somersault leaves them standing in the air.
    readBone(figure, spine, unbind, root.current.position, scratch.turn);
    root.current.position.add(scratch.lift.copy(offset).applyQuaternion(scratch.turn));
    root.current.quaternion.copy(scratch.turn).multiply(LEANING);
    // The two wings turn opposite ways about the spine, so one sign drives both.
    const driven = stroke?.current ?? null;
    const wanted = (driven ?? Math.sin(clock.elapsedTime * look.beatRate) * look.idle) * (1 - fold.current);
    shown.current = approach(shown.current, wanted, SMOOTHING, delta);
    const beat = shown.current;
    // Raised (tips up) and swept back on the upstroke, beaten down and forward on the downstroke.
    const sweep = look.sweep + beat * look.swing + fold.current * (Math.PI / 2 - look.sweep);
    const lift = beat * look.lift;
    right.current?.rotation.set(0, sweep, lift);
    left.current?.rotation.set(0, -sweep, -lift);
    if (tips && right.current && left.current) {
      const unit = look.height / PROP_HEIGHT;
      right.current.updateWorldMatrix(true, false);
      left.current.updateWorldMatrix(true, false);
      right.current.localToWorld(tips.right.set(look.tip[0] * unit - look.hinge, look.tip[1] * unit, 0));
      left.current.localToWorld(tips.left.set(-look.tip[0] * unit + look.hinge, look.tip[1] * unit, 0));
    }
  });

  if (!spine) return null;
  const scale = look.height / PROP_HEIGHT;
  return (
    <group ref={root}>
      {/* Each turning on its own shoulder blade. */}
      <group ref={left} position-x={-look.hinge}>
        <mesh geometry={halves.left} material={worn} scale={scale} position-x={look.hinge} renderOrder={1} />
      </group>
      <group ref={right} position-x={look.hinge}>
        <mesh geometry={halves.right} material={worn} scale={scale} position-x={-look.hinge} renderOrder={1} />
      </group>
    </group>
  );
}
