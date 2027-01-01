"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ComponentType, type RefObject } from "react";
import { Color, Vector3, type Group } from "three";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { approach, clamp01, easeOutCubic, ramp, smoothstep } from "../shared/easing";
import { placeOf, type BeastAct, type Figures, type Spot } from "./beastAct";
import { BEAST_MS, LET_GO_SECONDS, PUNCH_REACH } from "./beastTiming";
import { EYES, useBeastRig } from "./beastRig";
import { BEAST_SCALE, CUB_SCALE } from "./beastScale";
import { BeastShadow } from "./BeastShadow";
import { LoveHearts } from "./LoveHearts";
import { jawHolds, punchedAt } from "./jawHold";
import { standoff } from "./standoff";
import { createProwler, detour, facingTo, prowl, turned, type Crossing } from "./prowl";

const LUNGE = BEAST_MS.lunge / 1000;
/** The attack clip's own second when the jaws shut. */
const BITE_AT = 0.76;
/** How far from the prey's middle it stands to bite, at full size. */
const BITE_REACH = 1.75;
/** How fast it swings round behind them as the road bends. */
const CIRCLE_RATE = 7;
const RUN = 10;
const WALK = 3.2;
/** Further than this from its seat it runs there. */
const RUN_FROM = 3.5;
/** Seconds the portal is open before it comes out, and the twin takes to tear itself free. */
const PORTAL_SECONDS = 0.65;
const SPLIT_SECONDS = 1.9;
const LOVE_SECONDS = 2.6;
/** Bursting out of the portal in one leap, this far, before it lands and howls. */
const LEAP_SECONDS = 0.62;
const LEAP_LENGTH = 3.4;
const LEAP_HEIGHT = 1.1;
const HOWL_SPEED = 1.9;
const HOWL_SECONDS = 2.6 / HOWL_SPEED;
/** Its prey face down and the leg stretched out, it hauls from this much further back than it bit from. */
const HAUL_STEP_BACK = 0.68;
/** The mouth along the jaw's own bone, and the seconds it takes to close on the ankle and to let go. */
const MOUTH = 0.5;
const GRIP_SECONDS = 0.15;
const RELEASE_RATE = 6;
/** The run at a Susanoo: how far off it turns, and where it is thrown to. */
const RUN_UP = BEAST_MS.runUp / 1000;
const RUN_UP_FROM = 6.6;
const THROWN_TO = 7.2;
const THROWN = BEAST_MS.thrown / 1000;
/** How long the clip is, and when in its throw the wolf hits the ground. */
const THROWN_CLIP = 2.73;
const FLIGHT_SECONDS = 0.7;
/** From its middle to its muzzle, where the fist meets it. */
const MUZZLE = 1.3;
const RED = new Color("#ff1a08");
const goal = new Vector3();
const prey = new Vector3();
const side = new Vector3();
const behind = new Vector3();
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
  crossing: Crossing;
  /** The ground's height beside the road, null over water. */
  ground: (x: number, z: number) => number | null | undefined;
}

/** Morwen's wolf: out of a portal, sat by the road watching its prey, on them in one leap and dragging them back. */
export function Wolf(props: WolfProps) {
  const {
    seat,
    preyId,
    preyTile,
    back,
    figures,
    act,
    portal,
    portalHeading,
    fed,
    form,
    elder,
    wolves,
    id,
    Portal,
    crossing,
    ground,
  } = props;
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
  /** Which side of its prey it has its teeth in (an angle round them). */
  const grip = useRef(0);
  /** Whether the drag has begun, and for how long its teeth have been in them. */
  const pulled = useRef(false);
  const hauledFor = useRef(0);
  /** Which side it came at the Susanoo from. */
  const approachFrom = useRef<ReturnType<typeof standoff> | null>(null);
  const hold = useRef({ at: new Vector3(), grip: 0 });
  const jaw = useMemo(() => rig.model.getObjectByName("jaw"), [rig]);
  // Sent away mid-bite: nobody's leg stays held by nothing.
  useEffect(() => {
    const teeth = hold.current;
    return () => void (teeth.grip = 0);
  }, []);
  const way = useRef({ x: 0, z: 0, lift: 0 });

  useFrame(({ camera, clock: { elapsedTime } }, frame) => {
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
      approachFrom.current = null;
      pulled.current = false;
      hauledFor.current = 0;
    }
    limp.current = prey.distanceToSquared(lastPrey.current) > 1e-5 ? 0 : limp.current + delta;
    // The playback's drag can start a little before this clock says the jaws are shut.
    if (act?.act === "attack" && age > LUNGE * 0.5 && limp.current === 0) pulled.current = true;
    lastPrey.current.copy(prey);
    let held = 0;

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
    } else if (doing === "arrive" && form !== "twin" && age < PORTAL_SECONDS + LEAP_SECONDS + HOWL_SECONDS) {
      const out = ramp(age, PORTAL_SECONDS, LEAP_SECONDS);
      side.set(Math.sin(portalHeading), 0, Math.cos(portalHeading));
      beast.at.copy(start.current).addScaledVector(side, LEAP_LENGTH * out);
      beast.at.y = start.current.y + Math.sin(Math.PI * out) * LEAP_HEIGHT;
      beast.yaw = out < 1 ? portalHeading : turned(beast.yaw, facingTo(beast.at, prey), delta * 5);
      // Through the hole in the air at its full size within a stride.
      shown = Math.min(1, out * 5);
      eager = (1 - out) * 0.4;
      if (out < 1) rig.play("attack", { once: true, speed: 0.95 }, act?.id);
      else rig.play("howl", { once: true, speed: HOWL_SPEED, fade: 0.15 }, act?.id);
    } else if (doing === "punched" && age < RUN_UP + LUNGE + THROWN) {
      // Off to one side for a run at it, into the Susanoo's fist, and back through the air.
      const from = (approachFrom.current ??= standoff(prey, camera.position, back, ground, THROWN_TO));
      behind.set(from.x, 0, from.z);
      const floor = (distance: number) =>
        (from.onRoad ? null : ground(prey.x + from.x * distance, prey.z + from.z * distance)) ?? prey.y;
      if (age < RUN_UP) {
        spot.copy(prey).addScaledVector(behind, RUN_UP_FROM).setY(floor(RUN_UP_FROM));
        beast.at.lerpVectors(start.current, spot, smoothstep(age / RUN_UP));
        beast.yaw = turned(
          beast.yaw,
          age < RUN_UP * 0.7 ? facingTo(start.current, spot) : facingTo(spot, prey),
          delta * 12,
        );
        rig.play("run", {}, act?.id);
      } else if (age < RUN_UP + LUNGE) {
        const leap = ramp(age, RUN_UP + LUNGE * 0.5, LUNGE * 0.5);
        beast.at.copy(prey).addScaledVector(behind, RUN_UP_FROM + (PUNCH_REACH + MUZZLE - RUN_UP_FROM) * leap);
        beast.at.y = floor(RUN_UP_FROM) * (1 - leap) + (prey.y + 1.6 - leap * 0.7) * leap;
        beast.yaw = turned(beast.yaw, facingTo(beast.at, prey), delta * 12);
        rig.play("attack", { once: true, speed: BITE_AT / LUNGE, fade: 0.12 }, act?.id);
      } else {
        const hit = age - RUN_UP - LUNGE;
        const flown = ramp(hit, 0, FLIGHT_SECONDS);
        const slid = easeOutCubic(ramp(hit, 0, FLIGHT_SECONDS * 1.7));
        const thrown = PUNCH_REACH + MUZZLE + (THROWN_TO - PUNCH_REACH - MUZZLE) * slid;
        beast.at.copy(prey).addScaledVector(behind, thrown);
        beast.at.y = floor(thrown) + 0.9 * (1 - flown) + Math.sin(Math.PI * flown) * 1.1;
        rig.play("thrown", { once: true, fade: 0.06, speed: THROWN_CLIP / THROWN }, act?.id);
      }
      if (preyId) punchedAt.set(preyId, beast.at);
    } else if ((doing === "attack" || doing === "recoil") && age < LUNGE && !(doing === "attack" && pulled.current)) {
      rig.play("attack", { once: true, speed: BITE_AT / LUNGE, fade: 0.12 }, act?.id);
      beast.yaw = turned(beast.yaw, facingTo(beast.at, prey), delta * 9);
      side.subVectors(start.current, prey).setY(0);
      const [from, far] = [Math.atan2(side.x, side.z), side.length()];
      // Round them rather than through them, to the heel it bites.
      const out = smoothstep(ramp(age, LUNGE * 0.5, LUNGE * 0.46));
      grip.current = doing === "attack" ? turned(from, Math.atan2(back[0], back[2]), out) : from;
      spot.copy(prey);
      beast.at
        .copy(prey)
        .addScaledVector(side.set(Math.sin(grip.current), 0, Math.cos(grip.current)), far + (reach - far) * out);
      beast.at.y =
        Math.sin(Math.PI * ramp(age, LUNGE * 0.5, LUNGE * 0.46)) * 0.5 +
        start.current.y +
        (spot.y - start.current.y) * ramp(age, LUNGE * 0.5, 0.3);
    } else if (doing === "attack" && age < LUNGE + 4 && limp.current < LET_GO_SECONDS) {
      // Jaws shut on the ankle: it backs off down the road with them.
      hauledFor.current += delta;
      rig.play("haul", { fade: 0.15 });
      grip.current = turned(grip.current, Math.atan2(back[0], back[2]), delta * CIRCLE_RATE);
      side.set(Math.sin(grip.current), 0, Math.cos(grip.current));
      const stretched = HAUL_STEP_BACK * easeOutCubic(ramp(hauledFor.current, 0, 0.35));
      beast.at.copy(prey).addScaledVector(side, reach + stretched);
      beast.yaw = grip.current + Math.PI;
      held = ramp(hauledFor.current, 0, GRIP_SECONDS);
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
    // Holding its prey it's already on the road with them.
    const { x, z, lift } = detour(
      way.current,
      beast.at,
      doing === "attack" || doing === "punched" ? onTheRoad : crossing,
      delta,
    );
    node.position.set(beast.at.x + x, beast.at.y + lift, beast.at.z + z);
    node.rotation.y = beast.yaw;
    node.scale.setScalar(Math.max(1e-3, size * smoothstep(shown)));
    node.visible = shown > 0.01;

    const teeth = hold.current;
    teeth.grip = held > 0 ? held : Math.max(0, teeth.grip - delta * RELEASE_RATE);
    if (held > 0 && preyId && jaw) {
      node.updateWorldMatrix(true, true);
      jaw.localToWorld(teeth.at.set(0, MOUTH, 0));
      jawHolds.set(preyId, teeth);
    }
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

const onTheRoad: Crossing = () => null;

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
