"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  CylinderGeometry,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
  type Object3D,
} from "three";
import type { BowShots, ShotBeats } from "..";
import type { Acting } from "../core/acting";
import { useMitten } from "../core/mitten";
import { fadingMaterial, PROP_HEIGHT, usePropMesh } from "../core/props";
import { placeInWorld } from "../core/worldPlacement";
import { useDisposable } from "../shared/disposal";
import { approachLinear, clamp01 } from "../shared/easing";
import { bowShot } from "./bowShot";
import { ARROW_LENGTH, LightArrow, useArrowMaterials } from "./lightArrow";

/** The arrows' size in her hands, against their size falling on the board (ARROW_LENGTH), per unit of her height. */
export const ARROW_SCALE = 0.42;
/** The bow model tip to tip, as a share of her height (the one on her back: 1.05 of 1.7). */
const BOW_LENGTH = 1.05 / 1.7;
/** Where the string is tied, in the bow model's own units: it has none of its own. */
const TIPS = [new Vector3(0.1, 0.93, 0), new Vector3(0.31, -0.93, 0)] as const;
/** Where the bow is gripped, in its own units: its wood bellies out ahead of the string. */
const GRIP = -0.1;
/** Where each hand holds, ahead of its knuckles and out of its palm (see Mitten): the bow, and the string. */
const ROUND_BOW = [0.05, 0.3] as const;
const ON_STRING = [0.42, 0.16] as const;
/** How far each hand closes: round the wood, and hooked on the string or the arrow's end. */
const GRASP = 0.75;
const HOOK = 0.7;
const FADE_RATE = 9;
/** The loosed arrow: how long it's seen and how far it gets, in her heights. */
const FLIGHT_SECONDS = 0.45;
const FLIGHT_REACH = 3;
/** The string's twang once let go. */
const TWANG_SECONDS = 0.4;
const UP = new Vector3(0, 1, 0);

/** The bow, its string and the arrow strung between her two hands through each clip with a shot in it. */
export function DrawnBow({
  figure,
  size,
  shots,
  acting,
}: {
  figure: Object3D;
  /** How tall she stands, in world units. */
  size: number;
  shots: BowShots;
  acting: RefObject<Acting | null>;
}) {
  const root = useRef<Group>(null);
  const bow = useRef<Group>(null);
  const strings = useRef<(Mesh | null)[]>([]);
  const arrow = useRef<Group>(null);
  const model = usePropMesh("elvenBow");
  const wood = useDisposable(useMemo(() => fadingMaterial(model.material), [model.material]));
  const arrows = useArrowMaterials();
  const thread = useDisposable(useMemo(() => new CylinderGeometry(0.0025, 0.0025, 1, 5), []));
  const silk = useDisposable(useMemo(() => new MeshBasicMaterial({ color: "#d9f2b4", transparent: true }), []));
  const left = useMitten(figure, "Left");
  const right = useMitten(figure, "Right");
  const hooked = useRef(0);
  const presence = useRef(0);
  /** The last shot's beats: the bow is still fading once it's over. */
  const last = useRef<{ beats: ShotBeats; at: number } | null>(null);
  const loosed = useRef<{ from: Vector3; aim: Vector3 } | null>(null);
  const scratch = useMemo(
    () => ({
      left: new Vector3(),
      right: new Vector3(),
      aim: new Vector3(),
      up: new Vector3(),
      side: new Vector3(),
      back: new Vector3(),
      at: new Vector3(),
      nock: new Vector3(),
      line: new Vector3(),
      basis: new Matrix4(),
      turn: new Quaternion(),
    }),
    [],
  );

  useFrame((_, delta) => {
    const group = root.current;
    if (!group || !left || !right) return;
    const shot = bowShot(shots, acting.current);
    if (shot) last.current = shot;
    presence.current = approachLinear(presence.current, shot ? 1 : 0, FADE_RATE, delta);
    const hooking = shot !== null && shot.at < shot.beats.releaseSeconds;
    hooked.current = approachLinear(hooked.current, hooking ? 1 : 0, FADE_RATE * (hooking ? 1 : 2), delta);
    left.close(GRASP * presence.current);
    right.close(HOOK * hooked.current);
    group.visible = presence.current > 0.01;
    if (!group.visible || !last.current) return;
    const { beats, at } = last.current;
    const s = scratch;
    left.palmAt(s.left, ...ROUND_BOW);
    right.palmAt(s.right, ...ON_STRING);
    s.aim.subVectors(s.left, s.right).normalize();
    s.side.crossVectors(s.aim, UP).normalize();
    s.up.crossVectors(s.side, s.aim).normalize();
    s.back.copy(s.aim).negate();

    const unit = BOW_LENGTH / PROP_HEIGHT;
    if (bow.current) {
      s.basis.makeBasis(s.back, s.up, s.side.negate());
      s.turn.setFromRotationMatrix(s.basis);
      placeInWorld(bow.current, group, s.at.copy(s.left).addScaledVector(s.aim, GRIP * unit * size), size, s.turn);
      bow.current.updateWorldMatrix(true, false);
    }
    wood.setValues({ opacity: presence.current });
    silk.setValues({ opacity: presence.current * 0.9 });

    const nocked = at >= beats.nockSeconds && at < beats.releaseSeconds && shot !== null;
    // The string runs to her fingers while they hold it; let go, it trembles back to straight.
    const [top, bottom] = TIPS;
    s.nock.addVectors(top, bottom).multiplyScalar(unit / 2);
    const since = at - beats.releaseSeconds;
    if (nocked) bow.current?.worldToLocal(s.nock.copy(s.right));
    else if (since > 0 && since < TWANG_SECONDS)
      s.nock.setX(s.nock.x + Math.sin(since * 90) * 0.02 * (1 - since / TWANG_SECONDS));
    TIPS.forEach((tip, index) => {
      const string = strings.current[index];
      if (!string) return;
      s.at.copy(tip).multiplyScalar(unit);
      s.line.subVectors(s.nock, s.at);
      string.scale.set(1, s.line.length(), 1);
      string.position.copy(s.at).addScaledVector(s.line, 0.5);
      string.quaternion.setFromUnitVectors(UP, s.line.normalize());
    });

    if (!arrow.current) return;
    const half = (ARROW_LENGTH * ARROW_SCALE * size) / 2;
    if (nocked) {
      s.at.copy(s.right).addScaledVector(s.aim, half);
      loosed.current ??= { from: new Vector3(), aim: new Vector3() };
      loosed.current.from.copy(s.at);
      loosed.current.aim.copy(s.aim);
    }
    const flight = since / FLIGHT_SECONDS;
    // Her entrance flies its own arrow (see ArcherIntro).
    const flying = beats !== shots.intro && loosed.current !== null && flight >= 0 && flight < 1;
    arrow.current.visible = nocked || flying;
    if (flying && loosed.current) {
      s.at.copy(loosed.current.from).addScaledVector(loosed.current.aim, flight * FLIGHT_REACH * size);
      s.aim.copy(loosed.current.aim);
    }
    arrows.fade(flying ? 1 - flight ** 3 : clamp01((at - beats.nockSeconds) / 0.15));
    if (arrow.current.visible)
      placeInWorld(arrow.current, group, s.at, size * ARROW_SCALE, s.turn.setFromUnitVectors(UP, s.aim));
  });

  return (
    <group ref={root} visible={false}>
      <group ref={bow}>
        <mesh geometry={model.geometry} material={wood} scale={BOW_LENGTH / PROP_HEIGHT} castShadow />
        {TIPS.map((_, index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              strings.current[index] = mesh;
            }}
            geometry={thread}
            material={silk}
          />
        ))}
      </group>
      <group ref={arrow} visible={false}>
        <LightArrow materials={arrows} />
      </group>
    </group>
  );
}
