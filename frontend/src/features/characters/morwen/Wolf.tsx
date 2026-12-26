"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, useState, type ComponentType, type RefObject } from "react";
import { Color, Vector3, type Group } from "three";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { approach, clamp01, ramp, smoothstep } from "../shared/easing";
import { placeOf, type BeastAct, type Figures, type Spot } from "./beastAct";
import { BEAST_MS } from "./beastTiming";
import { BEAST_SCALE, CUB_SCALE, EYES, useBeastRig } from "./beastRig";
import { BeastShadow } from "./BeastShadow";
import { LoveHearts } from "./LoveHearts";
import { createProwler, facingTo, prowl, turned } from "./prowl";

const LUNGE = BEAST_MS.lunge / 1000;
/** The attack clip's own second when the jaws shut, and when it lets go. */
const BITE_AT = 0.76;
const BITE_ENDS = 1.4;
/** How far from the prey's middle it stands to bite, at full size. */
const BITE_REACH = 1.75;
const RUN = 10;
const WALK = 3.2;
/** Further than this from its seat it runs there. */
const RUN_FROM = 3.5;
/** Seconds the portal is open before it comes out, and the twin takes to tear itself free. */
const PORTAL_SECONDS = 0.65;
const SPLIT_SECONDS = 1.9;
const LOVE_SECONDS = 2.6;
/** Its prey still for this long, the drag is over and it lets go. */
const LET_GO_SECONDS = 0.45;
const RED = new Color("#ff1a08");
const goal = new Vector3();
const prey = new Vector3();
const side = new Vector3();
const spot = new Vector3();

interface WolfProps {
  /** Beside the road by its prey; null keeps it where it is (the prey is off the main path). */
  seat: Spot | null;
  preyId: string | null;
  preyTile: Spot;
  /** Which way "back" is for its prey, along the road. */
  back: Spot;
  figures: Figures;
  act: BeastAct | null;
  /** Where its portal opens as it arrives. */
  portal: Spot;
  portalHeading: number;
  fed: boolean;
  form: "grown" | "twin" | "cub";
  /** The wolf it splits off from. */
  elder: string | null;
  /** Where every wolf stands, for a twin to come out of its elder. */
  wolves: Map<string, Vector3>;
  id: string;
  /** The hole in the air it comes and goes through (the match's own, dyed red). */
  Portal: ComponentType<{ crossedAt: number; closesAt: number }>;
}

/** Morwen's wolf: out of a portal, sat by the road watching its prey, on them in one leap and dragging them back. */
export function Wolf(props: WolfProps) {
  const { seat, preyId, preyTile, back, figures, act, portal, portalHeading, fed, form, elder, wolves, id, Portal } =
    props;
  const rig = useBeastRig("wolf");
  const root = useRef<Group>(null);
  const love = useRef(0);
  const prowler = useRef(createProwler());
  const [clock] = useState(triggerClock);
  const size = BEAST_SCALE.wolf * (form === "cub" ? CUB_SCALE : 1);
  const reach = BITE_REACH * (form === "cub" ? 0.6 : 1);
  const start = useRef(new Vector3());
  const lastAct = useRef<number | null>(null);
  /** How long its prey has stood still while in its jaws. */
  const limp = useRef(0);
  const lastPrey = useRef(new Vector3());

  useFrame(({ clock: { elapsedTime } }, frame) => {
    const node = root.current;
    if (!node) return;
    const beast = prowler.current;
    const delta = Math.min(frame, 0.05);
    const age = clock.age(act?.id ?? null, elapsedTime);
    placeOf(prey, figures, preyId ?? "", preyTile);
    if (seat) goal.set(...seat);
    else goal.copy(beast.at);
    if (!beast.placed) {
      beast.placed = true;
      if (act?.act === "arrive") beast.at.set(...(form === "twin" && elder ? spotOf(wolves, elder, portal) : portal));
      else beast.at.copy(goal);
      beast.yaw = facingTo(beast.at, prey);
      wolves.set(id, beast.at);
    }
    if (act && act.id !== lastAct.current) {
      lastAct.current = act.id;
      start.current.copy(beast.at);
      limp.current = 0;
    }
    limp.current = prey.distanceToSquared(lastPrey.current) > 1e-5 ? 0 : limp.current + delta;
    lastPrey.current.copy(prey);

    let shown = 1;
    let eager = 0;
    const doing = act && age < (act.act === "love" ? LOVE_SECONDS : Infinity) ? act.act : null;
    if (doing === "arrive" && form === "twin" && age < SPLIT_SECONDS) {
      // Torn out of the first one: slowly at first, shaking, then all at once.
      const out = smoothstep(clamp01(age / SPLIT_SECONDS)) ** 2;
      const shake = Math.sin(elapsedTime * 47) * 0.07 * (1 - out);
      side.set(Math.cos(beast.yaw), 0, -Math.sin(beast.yaw));
      beast.at.copy(start.current).addScaledVector(side, out * 2.4 + shake);
      eager = 1 - out * 0.8;
      rig.play("howl", { once: true, speed: 0.95 }, act?.id);
    } else if (doing === "arrive" && age < PORTAL_SECONDS) {
      shown = 0;
    } else if ((doing === "attack" || doing === "recoil") && age < LUNGE) {
      rig.play("attack", { once: true, speed: BITE_AT / LUNGE, fade: 0.12 }, act?.id);
      beast.yaw = turned(beast.yaw, facingTo(beast.at, prey), delta * 9);
      side.subVectors(start.current, prey).setY(0).normalize();
      spot.copy(prey).addScaledVector(side, reach);
      beast.at.lerpVectors(start.current, spot, smoothstep(ramp(age, LUNGE * 0.58, LUNGE * 0.38)));
      beast.at.y =
        Math.sin(Math.PI * ramp(age, LUNGE * 0.58, LUNGE * 0.38)) * 0.5 + spot.y * ramp(age, LUNGE * 0.58, 0.3);
    } else if (doing === "attack" && age < LUNGE + 3 && limp.current < LET_GO_SECONDS) {
      // Jaws shut on them: round to the side it drags them to, never letting go.
      const held = age - LUNGE;
      rig.play("attack", { once: true, speed: held < 0.9 ? 0.42 : (BITE_ENDS - BITE_AT) / 1.5 }, act?.id);
      side.set(...back).normalize();
      spot.copy(prey).addScaledVector(side, reach);
      beast.at.lerp(spot, Math.min(1, delta * 9));
      beast.yaw = turned(beast.yaw, facingTo(beast.at, prey), delta * 10);
    } else if (doing === "recoil" && age < LUNGE + 0.7) {
      // Thrown off by whatever protects them.
      const t = ramp(age, LUNGE, 0.7);
      beast.at.lerpVectors(spotBeside(prey, start.current, reach), start.current, smoothstep(t));
      beast.at.y = Math.sin(Math.PI * t) * 0.9;
      rig.play("run", { speed: 0.6 });
    } else if (doing === "leave") {
      const gone = ramp(age, 0.55, 0.45);
      shown = 1 - gone;
      side.set(Math.sin(portalHeading), 0, Math.cos(portalHeading));
      beast.at.copy(start.current).addScaledVector(side, 1.6 * gone);
      beast.yaw = turned(beast.yaw, portalHeading, delta * 9);
      rig.play(gone > 0 ? "run" : "idle");
    } else {
      const far = beast.at.distanceTo(goal);
      const running = far > RUN_FROM || (beast.pace > WALK * 1.2 && far > 0.6);
      goal.y = seat ? seat[1] : beast.at.y;
      const moving = prowl(beast, goal, preyId ? prey : null, running ? Math.max(RUN, far / 0.9) : WALK, delta);
      if (moving) rig.play(running ? "run" : "walk", { speed: running ? 1 : Math.max(0.6, beast.pace / WALK) });
      else if (doing === "howl" && age < 2) rig.play("howl", { once: true }, act?.id);
      else if (fed || doing === "love") rig.play("love");
      else rig.play("idle");
    }

    const loving = fed || doing === "love";
    love.current = approach(love.current, loving ? 1 : 0, 4, delta);
    rig.eyes(loving ? EYES.loving : EYES.hungry, delta);
    rig.glow(RED, eager * (0.5 + 0.2 * Math.sin(elapsedTime * 30)));
    rig.update(delta);
    node.position.copy(beast.at);
    node.rotation.y = beast.yaw;
    node.scale.setScalar(Math.max(1e-3, size * smoothstep(shown)));
    node.visible = shown > 0.01;
  });

  const portalOpen = act?.act === "leave" || (act?.act === "arrive" && form !== "twin");
  return (
    <>
      <group ref={root}>
        <primitive object={rig.model} />
        <BeastShadow size={5} />
        <LoveHearts strength={love} height={3.1} />
      </group>
      {portalOpen && (
        <WolfPortal
          key={act.id}
          from={act.act === "leave" ? root : null}
          spot={portal}
          heading={portalHeading}
          Portal={Portal}
        />
      )}
    </>
  );
}

function spotOf(wolves: ReadonlyMap<string, Vector3>, id: string, fallback: Spot): Spot {
  const at = wolves.get(id);
  return at ? [at.x, at.y, at.z] : fallback;
}

function spotBeside(centre: Vector3, from: Vector3, reach: number): Vector3 {
  side.subVectors(from, centre).setY(0).normalize();
  return spot.copy(centre).addScaledVector(side, reach);
}

/** Its blood-red portal: where it's told to open, or just ahead of the wolf leaving (`from`). */
function WolfPortal({
  from,
  spot: place,
  heading,
  Portal,
}: {
  from: RefObject<Group | null> | null;
  spot: Spot;
  heading: number;
  Portal: WolfProps["Portal"];
}) {
  const group = useRef<Group>(null);
  const set = useRef(false);
  useFrame(() => {
    if (set.current || !group.current || !from?.current) return;
    set.current = true;
    const { x, y, z } = from.current.position;
    group.current.position.set(x + Math.sin(heading) * 1.7, y, z + Math.cos(heading) * 1.7);
  });
  return (
    <group ref={group} position={[...place]} rotation-y={heading}>
      <Portal crossedAt={PORTAL_SECONDS + 0.1} closesAt={from ? 0.95 : 1.5} />
    </group>
  );
}
