"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { MeshStandardMaterial, Quaternion, Vector3, type Group, type Mesh } from "three";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { approach, ramp, smoothstep } from "../shared/easing";
import { ShadowSmoke } from "../warden/ShadowSmoke";
import { placeOf, type BeastAct, type Figures, type Spot } from "./beastAct";
import { EYES, useBeastRig } from "./beastRig";
import { BEAST_SCALE, CUB_SCALE } from "./beastScale";
import { FROG_BITE_SECONDS } from "./beastTiming";
import { BeastShadow } from "./BeastShadow";
import { LoveHearts } from "./LoveHearts";

const FALL_SECONDS = 0.6;
const FALL_FROM = 9;
/** Acts it doesn't hold until told otherwise (seconds). */
const LASTS: Partial<Record<BeastAct["act"], number>> = { love: 2, tongue: 2.4, attack: 1.6, spit: 1.7 };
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
}

/** Morwen's frog: drops onto its tile, mouth open, and swallows whoever walks in, or is caught by its tongue. */
export function Frog({ at, heading, figures, act, cub }: FrogProps) {
  const rig = useBeastRig("frog");
  const body = useRef<Group>(null);
  const tongue = useRef<Mesh>(null);
  const love = useRef(0);
  const born = useAge();
  const [clock] = useState(triggerClock);
  const size = BEAST_SCALE.frog * (cub ? CUB_SCALE : 1);
  const flesh = useDisposable(
    useMemo(() => new MeshStandardMaterial({ color: "#c2374a", roughness: 0.3, emissive: "#4a0a12" }), []),
  );

  useFrame(({ clock: { elapsedTime } }, frame) => {
    const node = body.current;
    if (!node) return;
    const delta = Math.min(frame, 0.05);
    const life = born(elapsedTime);
    const age = clock.age(act?.id ?? null, elapsedTime);
    const doing = act && age < (LASTS[act.act] ?? Infinity) ? act.act : null;
    const fall = ramp(life, 0, FALL_SECONDS);
    const landed = life - FALL_SECONDS;
    const leaving = doing === "leave" ? ramp(age, 0.3, 0.8) : 0;
    let lift = (1 - fall * fall) * FALL_FROM + leaving * leaving * 14;
    if (landed < 0.7 && doing !== "leave") rig.play("leap", { once: true, speed: 0.95 });
    else if (doing === "leave") rig.play("leap", { once: true }, act?.id);
    else if (doing === "attack") {
      // Held open for them to go in, then shut at once and swallowed at its own pace.
      const speed = age < FROG_BITE_SECONDS ? SHUTS_AT / FROG_BITE_SECONDS : 1;
      rig.play("attack", { once: true, speed, fade: 0.08 }, act?.id);
    } else if (doing === "spit") rig.play("spit", { once: true, speed: 1, fade: 0.08 }, act?.id);
    else if (doing === "tongue") rig.play("tongue", { once: true, speed: 0.8, fade: 0.1 }, act?.id);
    else rig.play("idle");
    lift = Math.max(0, lift);
    const squash = landed > 0 ? Math.exp(-landed * 6) * Math.cos(landed * 16) * 0.22 : -0.08;
    node.position.y = lift;
    const biting = doing === "attack" ? Math.sin(Math.PI * ramp(age, 0, FROG_BITE_SECONDS * 1.7)) : 0;
    node.position.z = biting * BITE_LUNGE * size;
    const shown = size * (1 - smoothstep(ramp(leaving, 0.6, 0.4)));
    node.scale.set(shown * (1 + squash * 0.6), shown * (1 - squash), shown * (1 + squash * 0.6));
    love.current = approach(love.current, doing === "love" ? 1 : 0, 4, delta);
    rig.eyes(EYES.frog, delta);
    rig.update(delta);
    const caught = doing === "tongue" ? act?.playerId : undefined;
    if (!tongue.current) return;
    tongue.current.visible = caught !== undefined;
    if (caught === undefined) return;
    // Into its own frame, at the caught one's chest.
    placeOf(tip, figures, caught, at)
      .sub(reach.set(...at))
      .applyAxisAngle(UP, -heading);
    tip.y += 1.4;
    lash(tongue.current, size, age);
  });

  return (
    <group position={[...at]} rotation-y={heading}>
      <group ref={body}>
        <primitive object={rig.model} />
        <LoveHearts strength={love} height={2.6} />
      </group>
      <BeastShadow size={5.2 * size * 0.62} />
      <mesh ref={tongue} material={flesh} visible={false} frustumCulled={false}>
        <cylinderGeometry args={[1, 1.25, 1, 12]} />
      </mesh>
      <Landing />
    </group>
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
