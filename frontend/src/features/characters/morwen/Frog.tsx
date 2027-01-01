"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { Color, MathUtils, MeshStandardMaterial, Quaternion, Vector3, type Group, type Mesh } from "three";
import type { FrogFire } from "@/game/domain/characters/morwen/types";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { approach, ramp, smoothstep } from "../shared/easing";
import { ShadowSmoke } from "../warden/ShadowSmoke";
import { placeOf, type BeastAct, type Figures, type Spot } from "./beastAct";
import { EYES, useBeastRig } from "./beastRig";
import { BEAST_SCALE, CUB_SCALE } from "./beastScale";
import { BEAST_MS, FLEE_HOPS, FROG_BITE_SECONDS } from "./beastTiming";
import { BeastShadow } from "./BeastShadow";
import { FrogBlaze, type Blaze } from "./FrogBlaze";
import { frogFlight, HOP_SECONDS } from "./frogFlight";
import { useFrogSmoke } from "./frogSmoke";
import { LoveHearts } from "./LoveHearts";
import { scorch } from "./scorch";

const FALL_SECONDS = 0.6;
const FALL_FROM = 9;
/** Acts it doesn't hold until told otherwise (seconds). */
const LASTS: Partial<Record<BeastAct["act"], number>> = { love: 2, tongue: 2.4, attack: 1.6, spit: 1.7, douse: 3 };
/** How high its hops carry it for each unit they cross, and the least they do. */
const HOP_RISE = 0.34;
const HOP_LEAST = 1.3;
/** What its hide glows with as it burns away. */
const EMBERS: Record<FrogFire, Color> = {
  scarlet: new Color("#ff6a14").multiplyScalar(3),
  black: new Color("#c8101c").multiplyScalar(2),
};
/** How black the fire leaves it, and how black it is as it goes to ash. */
const SINGED = 0.72;
/** The leap clip's own length. */
const LEAP_SECONDS = 1.08;
/** Its longest side as modelled (see scorch). */
const MODEL_SIZE = 2.6;
/** Its tongue's root inside the open mouth, in model units. */
const TONGUE = new Vector3(0, 1.05, 0.55);
/** The attack clip's own second when the jaws are shut. */
const SHUTS_AT = 0.32;
/** How far it throws itself at whoever it bites. */
const BITE_LUNGE = 0.55;
const UP = new Vector3(0, 1, 0);
const root = new Vector3();
const tip = new Vector3();
const reach = new Vector3();
const turn = new Quaternion();

interface FrogProps {
  /** On its tile, a little to the side, so the road still shows past it. */
  at: Spot;
  heading: number;
  figures: Figures;
  act: BeastAct | null;
  cub: boolean;
  /** What burns on it. */
  fire: FrogFire | null;
  ownerId: string;
  /** The ground's height beside the road, null over water. */
  ground: (x: number, z: number) => number | null | undefined;
}

/**
 * Morwen's frog: drops onto its tile, mouth open, and swallows whoever walks in, or is caught by its tongue. Set alight
 * it flees in hops to another tile, and there burns until she tears the fire off it or it goes to ash.
 */
export function Frog({ at, heading, figures, act, cub, fire, ownerId, ground }: FrogProps) {
  const rig = useBeastRig("frog");
  const place = useRef<Group>(null);
  const body = useRef<Group>(null);
  const blaze = useRef<Blaze>({ power: 0, torn: 0 });
  const stood = useRef({ at, heading, from: at, fromHeading: heading });
  /** How far the fire has taken hold, and how black it has left the hide. */
  const scorched = useRef({ heat: 0, soot: 0 });
  const hide = useMemo(() => scorch(rig.model, MODEL_SIZE), [rig]);
  const tongue = useRef<Mesh>(null);
  const love = useRef(0);
  const born = useAge();
  const [clock] = useState(triggerClock);
  const size = BEAST_SCALE.frog * (cub ? CUB_SCALE : 1);
  // Kept once the fire is off it, for the flames being torn away.
  const [lit, setLit] = useState(fire);
  if (fire && fire !== lit) setLit(fire);
  const smoke = useFrogSmoke(lit);
  const flesh = useDisposable(
    useMemo(() => new MeshStandardMaterial({ color: "#c2374a", roughness: 0.3, emissive: "#4a0a12" }), []),
  );

  useFrame(({ clock: { elapsedTime } }, frame) => {
    const node = body.current;
    const spot = place.current;
    if (!node || !spot) return;
    const delta = Math.min(frame, 0.05);
    const life = born(elapsedTime);
    const age = clock.age(act?.id ?? null, elapsedTime);
    const doing = act && age < (LASTS[act.act] ?? Infinity) ? act.act : null;
    const fall = ramp(life, 0, FALL_SECONDS);
    const landed = life - FALL_SECONDS;
    const leaving = doing === "leave" ? ramp(age, 0.3, 0.8) : 0;
    let lift = (1 - fall * fall) * FALL_FROM + leaving * leaving * 14;

    const fleeing = doing === "flee" && age < BEAST_MS.flee / 1000;
    const was = stood.current;
    if (!fleeing) Object.assign(was, { at, heading, from: at, fromHeading: heading });
    else if (was.at !== at) Object.assign(was, { from: was.at, fromHeading: was.heading, at, heading });
    const flight = frogFlight(fleeing ? age : Infinity);
    const [fx, fy, fz] = was.from;
    const [dx, dz] = [at[0] - fx, at[2] - fz];
    spot.position.set(fx + dx * flight.along, fy + (at[1] - fy) * flight.along, fz + dz * flight.along);
    if (fleeing && flight.along > 0 && flight.along < 1)
      spot.position.y = Math.max(spot.position.y - 0.4, ground(spot.position.x, spot.position.z) ?? spot.position.y);
    lift += flight.lift * Math.max(HOP_LEAST, (Math.hypot(dx, dz) / FLEE_HOPS) * HOP_RISE) * (fleeing ? 1 : 0);
    const bolts = Math.atan2(dx, dz);
    const turned =
      was.fromHeading + MathUtils.euclideanModulo(bolts - was.fromHeading + Math.PI, Math.PI * 2) - Math.PI;
    spot.rotation.y = fleeing ? MathUtils.lerp(was.fromHeading, turned, ramp(age, 0, 0.3)) : heading;

    // The fire catches from below, burns on, flares as it eats the frog up, or is wrung off it.
    const burning = blaze.current;
    const dying = doing === "ash" ? ramp(age, 0.55, 1.35) : 0;
    const flare = doing === "ash" ? Math.sin(Math.PI * ramp(age, 0, 1.5)) * 0.55 : 0;
    burning.torn = doing === "douse" ? smoothstep(ramp(age, 0.3, 0.75)) : 0;
    const alight = fire !== null || (doing === "douse" && burning.torn < 1);
    const skin = scorched.current;
    skin.heat = approach(skin.heat, alight ? 1 : 0, alight ? 2.6 : 9, delta);
    skin.soot = approach(skin.soot, alight ? SINGED : 0, alight ? 2 : 0.9, delta);
    burning.power = skin.heat * (1 - dying ** 3) + flare;
    if (lit) hide.ember.copy(EMBERS[lit]);
    hide.burn(skin.soot + (1 - skin.soot) * ramp(doing === "ash" ? age : 0, 0, 0.6), 1 - dying);
    smoke.step({
      place: spot.position,
      lift,
      size,
      heading: spot.rotation.y,
      power: burning.power,
      torn: burning.torn,
      hop: fleeing ? flight.hop : null,
      act: doing,
      age,
      dying,
      owner: figures.get(ownerId) ?? null,
      delta,
      now: elapsedTime,
    });
    const alarmed = burning.power > 0.3 && burning.torn < 0.5 && doing !== "ash";

    if (fleeing && flight.hop >= 0 && flight.hop < FLEE_HOPS)
      rig.play("leap", { once: true, speed: LEAP_SECONDS / HOP_SECONDS, fade: 0.08 }, `${act?.id}:${flight.hop}`);
    else if (doing === "ignite") rig.play("leap", { once: true, speed: 1.5, fade: 0.06 }, act?.id);
    else if (landed < 0.7 && doing !== "leave") rig.play("leap", { once: true, speed: 0.95 });
    else if (doing === "leave") rig.play("leap", { once: true }, act?.id);
    else if (doing === "attack") {
      // Held open for them to go in, then shut at once and swallowed at its own pace.
      const speed = age < FROG_BITE_SECONDS ? SHUTS_AT / FROG_BITE_SECONDS : 1;
      rig.play("attack", { once: true, speed, fade: 0.08 }, act?.id);
    } else if (doing === "spit") rig.play("spit", { once: true, speed: 1, fade: 0.08 }, act?.id);
    else if (doing === "tongue") rig.play("tongue", { once: true, speed: 0.8, fade: 0.1 }, act?.id);
    else rig.play("idle", { speed: alarmed ? 2.6 : 1 });
    lift = Math.max(0, lift);
    const squash = landed > 0 ? Math.exp(-landed * 6) * Math.cos(landed * 16) * 0.22 : -0.08;
    // Jolted off the ground as the fire bites, and shaking itself like a wet dog once it's off.
    if (doing === "ignite") lift += Math.sin(Math.PI * ramp(age, 0.12, 0.5)) * 1.1;
    const shaken = doing === "douse" ? Math.sin(Math.PI * ramp(age, 1.05, 0.75)) * 0.3 : 0;
    const shiver = alarmed && !fleeing ? 0.045 : 0;
    node.rotation.set(
      -flight.pitch * 0.42,
      Math.sin(elapsedTime * 38) * shaken + Math.sin(elapsedTime * 31) * shiver,
      Math.sin(elapsedTime * 38 + 0.9) * shaken * 0.5 + Math.sin(elapsedTime * 43) * shiver * 0.6,
    );
    node.position.y = lift;
    const biting = doing === "attack" ? Math.sin(Math.PI * ramp(age, 0, FROG_BITE_SECONDS * 1.7)) : 0;
    node.position.z = biting * BITE_LUNGE * size;
    const shown = size * (1 - smoothstep(ramp(leaving, 0.6, 0.4)));
    const low = squash + flight.crouch * 0.24 + dying * 0.3;
    node.scale.set(shown * (1 + low * 0.6), shown * (1 - low), shown * (1 + low * 0.6));
    node.visible = dying < 1;
    love.current = approach(love.current, doing === "love" ? 1 : 0, 4, delta);
    rig.eyes(EYES.frog, delta);
    rig.update(delta);
    const stuck = doing === "tongue" ? act?.playerId : undefined;
    if (!tongue.current) return;
    tongue.current.visible = stuck !== undefined;
    if (stuck === undefined) return;
    // Into its own frame, at the caught one's chest.
    placeOf(tip, figures, stuck, at)
      .sub(reach.set(...at))
      .applyAxisAngle(UP, -heading);
    tip.y += 1.4;
    lash(tongue.current, size, age);
  });

  return (
    <>
      <group ref={place} position={[...at]} rotation-y={heading}>
        <group ref={body}>
          <primitive object={rig.model} />
          <FrogBlaze model={rig.model} fire={lit} blaze={blaze} />
          <LoveHearts strength={love} height={2.6} />
        </group>
        <BeastShadow size={5.2 * size * 0.62} />
        <mesh ref={tongue} material={flesh} visible={false} frustumCulled={false}>
          <cylinderGeometry args={[1, 1.25, 1, 12]} />
        </mesh>
        <Landing />
      </group>
      {smoke.meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </>
  );
}

/** From its mouth to `tip`, stuck to the one it caught all the way back in. */
function lash(mesh: Mesh, size: number, age: number): void {
  root.copy(TONGUE).multiplyScalar(size);
  tip.lerpVectors(root, tip, smoothstep(ramp(age, 0.12, 0.4)));
  reach.subVectors(tip, root);
  const length = Math.max(0.01, reach.length());
  mesh.position.lerpVectors(root, tip, 0.5);
  mesh.quaternion.copy(turn.setFromUnitVectors(UP, reach.divideScalar(length)));
  mesh.scale.set(0.13, length, 0.09);
}

/** Mud and dust thrown up where it lands. */
function Landing() {
  const age = useAge();
  const [down, setDown] = useState(false);
  useFrame(({ clock }) => {
    if (!down && age(clock.elapsedTime) > FALL_SECONDS) setDown(true);
  });
  return down ? <ShadowSmoke position={[0, -0.4, 0]} seed={5} tint="#5a4a2c" /> : null;
}
