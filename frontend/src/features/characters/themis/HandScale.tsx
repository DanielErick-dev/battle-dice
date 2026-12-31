"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Quaternion, Vector3, type Group, type Object3D, type SpriteMaterial } from "three";
import type { Acting } from "../core/acting";
import { useBone } from "../core/bones";
import { useFist } from "../core/fist";
import { useGilded } from "./gilded";
import { placeInWorld } from "../core/worldPlacement";
import { ADDITIVE } from "../shared/additive";
import { useSoftDisc } from "../shared/softDisc";
import { scaleAt, type HandScaleBeats } from "./scaleSway";

/** Shares of her height: each arm of the beam, how far it hangs under her fist, and a pan's own scale. */
const ARM = 0.105;
const HANG = 0.045;
const PAN = 0.07;
const BEAM_THICKNESS = 0.11;
/** Measured in the Meshy parts' own units: the bar's height in the beam, the pan's hook. */
const BAR_Y = 0.55;
const PAN_HOOK = 1;

/** The scale of justice she lifts in her left hand in her own gesture, a small one of the verdict's. */
export function HandScale({
  figure,
  size,
  beats,
  acting,
}: {
  figure: Object3D;
  size: number;
  beats: HandScaleBeats;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const hung = useRef<Group>(null);
  const beam = useRef<Group>(null);
  const pans = useRef<Group>(null);
  const glow = useRef<SpriteMaterial>(null);
  const hand = useBone(figure, "LeftHand");
  const readFist = useFist(figure, "Left");
  const beamMesh = useGilded("scaleBeam");
  const panMesh = useGilded("scalePan");
  const disc = useSoftDisc();
  const scratch = useMemo(() => ({ at: new Vector3(), turn: new Quaternion() }), []);

  useFrame(() => {
    const [group, node] = [root.current, hung.current];
    if (!group || !node || !hand) return;
    const now = acting.current;
    const { grown, tip, shine } = scaleAt(beats, now?.clip === "signature" ? now.seconds : -1);
    const fist = grown > 0 ? readFist() : null;
    group.visible = fist !== null;
    if (!fist) return;
    hand.localToWorld(scratch.at.copy(fist.grip));
    placeInWorld(node, group, scratch.at, size * grown, figure.getWorldQuaternion(scratch.turn));
    beam.current?.rotation.set(0, 0, tip);
    const [across, drop] = [ARM * Math.cos(tip), ARM * Math.sin(tip)];
    const [left, right] = pans.current?.children ?? [];
    left?.position.set(-across, -HANG - drop, 0);
    right?.position.set(across, -HANG + drop, 0);
    if (glow.current) glow.current.opacity = shine * 0.7;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={hung}>
        <group ref={beam} position-y={-HANG}>
          <mesh
            geometry={beamMesh.geometry}
            material={beamMesh.material}
            scale={[ARM, BEAM_THICKNESS, BEAM_THICKNESS]}
            position-y={-BAR_Y * BEAM_THICKNESS}
          />
        </group>
        <group ref={pans}>
          {["left", "right"].map((side) => (
            <group key={side}>
              <mesh geometry={panMesh.geometry} material={panMesh.material} scale={PAN} position-y={-PAN_HOOK * PAN} />
            </group>
          ))}
        </group>
        <sprite scale={0.5} position-y={-HANG - 0.05}>
          <spriteMaterial ref={glow} {...ADDITIVE} map={disc} color="#f5c45a" opacity={0} />
        </sprite>
      </group>
    </group>
  );
}
