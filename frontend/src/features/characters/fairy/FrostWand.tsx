"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Color, Object3D as Dummy, Vector3, type Group, type InstancedMesh, type Object3D } from "three";
import { useAge } from "@/features/shared/three/useAge";
import { useFist } from "../core/fist";
import { handUnit, InHand } from "../core/inHand";
import { useConjured } from "../core/conjured";
import { Prop, PROP_HEIGHT, usePropMesh } from "../core/props";
import { AdditiveMaterial } from "../shared/additive";
import { approach, growOrFade } from "../shared/easing";
import { useSnowCrystals } from "./snowCrystals";

/** The wand's length, in model units (Meshy figures stand 1.7), and how much of it is below the grip. */
const WAND_LENGTH = 0.95;
const GRIP = 0.18;
/** How quickly the wand appears in the hand, and fades once put away. */
const GROW_RATE = 8;
const FADE_RATE = 4;
/** The frosty glow round its snowflake head, past 1.0 so it blooms; and the snow glittering off it. */
const TIP_GLOW = new Color("#bdf3ff").multiplyScalar(2.2);
const TIP_SNOW = "#eafaff";
const SWIRL_SNOW = new Color(TIP_SNOW).multiplyScalar(1.8);
/** Her flourish: snowflakes spiralling up off the wand, how far out, how high, and how fast they turn. */
const SWIRL_FLAKES = 40;
const SWIRL_RADIUS = 0.15;
const SWIRL_HEIGHT = 0.5;
const SWIRL_TURN_RATE = 2.6;
/** How quickly the flourish swells, and dies down. */
const FLOURISH_RATE = 3;
const UP = new Vector3(0, 1, 0);
const DUST = new Color("#7fe3ff").multiplyScalar(2.6);

interface FrostWandProps {
  figure: Object3D;
  active: RefObject<boolean>;
  /** Filled every frame with where the wand's snowflake head is, in world space (for snow it casts). */
  tip?: Vector3;
  /** Seconds after mount to pour a big snow flourish (her intro, see CharacterDefinition.introWand). */
  flourish?: { from: number; to: number };
}

/** Her wand, in her right fist. */
export function FrostWand(props: FrostWandProps) {
  return (
    <InHand figure={props.figure} bone="RightHand">
      {(hand) => <Held {...props} hand={hand} />}
    </InHand>
  );
}

function Held({ figure, hand, active, tip, flourish }: FrostWandProps & { hand: Object3D }) {
  const wand = usePropMesh("frostWand");
  const { material, form } = useConjured(wand.material, DUST, PROP_HEIGHT);
  const head = useRef<Group>(null);
  const group = useRef<Group>(null);
  const strength = useRef(0);
  const readFist = useFist(figure);
  const scratch = useMemo(() => ({ hand: new Vector3(), figure: new Vector3() }), []);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    strength.current = growOrFade(strength.current, active.current, GROW_RATE, FADE_RATE, delta);
    node.visible = strength.current > 0.01;
    if (!node.visible) return;

    const unit = handUnit(hand, figure, scratch);
    const fist = readFist();
    if (fist) {
      node.position.copy(fist.grip);
      // Out between her fingers and her thumb: her wand clips (scripts/blender/fairy.py) are aimed for this.
      node.quaternion.setFromUnitVectors(UP, fist.fingers.add(fist.thumb).normalize());
    }
    node.scale.setScalar(unit);
    form(strength.current);
    head.current?.scale.setScalar(Math.max(0.001, strength.current));
    if (tip) {
      node.updateWorldMatrix(true, false);
      node.localToWorld(tip.set(0, WAND_LENGTH * (1 - GRIP), 0));
    }
  });

  return (
    <group ref={group} visible={false}>
      {/* Gripped low on the shaft, the snowflake head out past the fingers. */}
      <group position-y={WAND_LENGTH * (0.5 - GRIP)}>
        <Prop geometry={wand.geometry} material={material} height={WAND_LENGTH} />
      </group>
      {/* Its head glows, and snow glitters off it. */}
      <group ref={head} position-y={WAND_LENGTH * (1 - GRIP) * 0.9}>
        <mesh>
          <sphereGeometry args={[0.035, 12, 12]} />
          <AdditiveMaterial color={TIP_GLOW} opacity={0.8} />
        </mesh>
        <Sparkles count={26} scale={0.32} size={3.5} speed={0.7} noise={0.6} color={TIP_SNOW} opacity={0.95} />
        {flourish && <Flourish {...flourish} />}
      </group>
    </group>
  );
}

/** Snow and fairy dust pouring off the wand's head between `from` and `to` seconds. */
function Flourish({ from, to }: { from: number; to: number }) {
  const root = useRef<Group>(null);
  const swirl = useRef<InstancedMesh>(null);
  const strength = useRef(0);
  const age = useAge();
  const snow = useSnowCrystals(0.06, SWIRL_SNOW);
  const dummy = useMemo(() => new Dummy(), []);

  useFrame(({ clock }, delta) => {
    const t = age(clock.elapsedTime);
    strength.current = approach(strength.current, t >= from && t < to ? 1 : 0, FLOURISH_RATE, delta);
    const node = root.current;
    if (!node) return;
    node.visible = strength.current > 0.02;
    if (!node.visible) return;
    node.scale.setScalar(strength.current);
    const mesh = swirl.current;
    if (!mesh) return;
    for (let index = 0; index < SWIRL_FLAKES; index++) {
      const phase = index / SWIRL_FLAKES;
      // Each rises from the head and widens as it goes, round and round, then starts again.
      const rise = (phase + t * 0.45) % 1;
      const angle = phase * Math.PI * 2 * 7 + t * SWIRL_TURN_RATE;
      const radius = SWIRL_RADIUS * (0.3 + rise);
      dummy.position.set(Math.cos(angle) * radius, rise * SWIRL_HEIGHT, Math.sin(angle) * radius);
      dummy.rotation.set(angle, t * 3 + index, 0);
      dummy.scale.setScalar(Math.sin(rise * Math.PI) * 1.4);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root} visible={false}>
      <mesh>
        <sphereGeometry args={[0.11, 16, 16]} />
        <AdditiveMaterial color={DUST} opacity={0.45} />
      </mesh>
      <instancedMesh ref={swirl} args={[snow.geometry, snow.material, SWIRL_FLAKES]} frustumCulled={false} />
      <Sparkles
        count={70}
        scale={[0.35, 0.6, 0.35]}
        position-y={0.25}
        size={4.5}
        speed={1.2}
        noise={0.4}
        color={DUST}
      />
      <Sparkles count={50} scale={0.4} position-y={0.1} size={3.5} speed={0.7} noise={0.4} color={TIP_SNOW} />
    </group>
  );
}
