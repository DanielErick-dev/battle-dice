"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentRef } from "react";
import { MOUSE, PerspectiveCamera, TOUCH, Vector3, Raycaster, Vector2 } from "three";
import type { CardCastView, TileEffectView } from "../../model/matchView";
import type { BoardLayout, Vec3 } from "@/features/shared/board/boardLayout";
import {
  BASE_DIRECTION,
  BASE_DISTANCE,
  BASE_FOV,
  boardScaleFor,
  CHASE_DISTANCE,
  CHASE_SECONDS,
  FIT_ASPECT,
  FOLLOW_RATE,
  QUICK_RATE,
  HELD_ZOOM_DEGREES,
  HELD_ZOOM_IN,
  HELD_ZOOM_OUT,
  FOV_KICK_DECAY,
  FOV_KICK_DEGREES,
  SPOT_ELEVATION,
  SPOT_HEIGHT,
  SPOT_RATE,
  VICTORY_DISTANCE,
  closeUpLift,
  LIFT_RATE,
  MIN_ZOOM,
  ZOOM_PULL,
} from "./rigTuning";
import { clearTurn } from "./clearView";
import { CAST_SHOTS, shotOf, type Shot } from "./shots";
import { decayTrauma, shakeOffset } from "./shake";
import { zoomAim, type ZoomAim } from "./zoomAim";
import { figurePositions } from "../token/figureTrack";
import type { CameraChase, CameraFraming, CameraSpotlight } from "./types";

export { boardScaleFor } from "./rigTuning";
export type { CameraFraming } from "./types";

interface CameraRigProps {
  layout: BoardLayout;
  /** Where the action is (the moving or active player). */
  focus: Vec3;
  /** The figure whose live position is followed instead of `focus` (its tile), when the camera is just watching. */
  focusFigure: string | null;
  /** How the camera frames the play: following the focus up close or from midway, or the whole board. */
  framing: CameraFraming;
  /** Effect being shown; each new one gets its shot. */
  effect: TileEffectView | null;
  /** Someone won: close in on them and circle around. */
  celebrating: boolean;
  /** Card being played; each new one may get its shot. */
  cast: CardCastView | null;
  /** The viewer moved the camera themselves: it stays where they put it, following nobody. */
  free: boolean;
  /** Called as the viewer drags the camera across the board. */
  onFreeLook: () => void;
  /** A figure's move to swing round and film from the front. */
  spotlight: CameraSpotlight | null;
  /** Something moving on its own to follow live, up close, instead of the focus (the Void at work). */
  chase: CameraChase | null;
  /** Darting over to the focus rather than gliding (a glance at where an ability lands). */
  quick?: boolean;
  /** How hard knocks shake the camera: 1 in full, less on the cheap rung, 0 under reduced motion. */
  shakeScale?: number;
  /** Time stands still before a blow: the lens leans in on it. */
  held?: boolean;
}

/** Following moves camera and target together so the player's orbit angle is kept; a drag sets it `free`. */
export function CameraRig({
  layout,
  focus,
  focusFigure,
  framing,
  effect,
  celebrating,
  cast,
  free,
  onFreeLook,
  spotlight,
  chase,
  quick = false,
  shakeScale = 1,
  held = false,
}: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const zooming = useRef(true);
  /** The viewer is dragging the camera (between OrbitControls' start and end). */
  const dragging = useRef(false);
  const lastGoalDistance = useRef(0);
  const wasFree = useRef(false);
  const lastEffect = useRef<TileEffectView | null>(null);
  const lastCast = useRef<CardCastView | null>(null);
  const chased = useRef({ key: -1, until: 0 });
  const shot = useRef({
    closeUpFactor: 1,
    closeUpUntil: 0,
    trauma: 0,
    fovKick: 0,
  });
  const lean = useRef({ zoom: 0, at: 0 });
  const appliedShake = useRef(new Vector3());
  /** What the wheel is zooming in on, and the distance it left the camera at. */
  const wheel = useRef<{ aim: ZoomAim | null; distance: number }>({ aim: null, distance: 0 });
  /** How far the aim is raised to the face right now (see closeUpLift). */
  const lift = useRef(0);
  /** The front shot under way (until `until`), and the orbit direction to come back to after it. */
  const spot = useRef({
    key: null as string | null,
    until: 0,
    target: new Vector3(),
    direction: new Vector3(),
    distance: 0,
    restore: null as Vector3 | null,
  });
  const scratch = useRef({
    goal: new Vector3(),
    offset: new Vector3(),
    step: new Vector3(),
    beforeUpdate: new Vector3(),
  });

  const aspectFit = Math.max(1, FIT_ASPECT / aspect);
  const overviewDistance = BASE_DISTANCE * boardScaleFor(layout) * aspectFit;
  const followDistance = BASE_DISTANCE * aspectFit;
  // Midway (in proportion) between up close and the whole board.
  const midDistance = Math.sqrt(followDistance * overviewDistance);

  useEffect(() => {
    // The match opens already framed as chosen (on the player, unless it's the whole board).
    const startDistance = framing === "close" ? followDistance : framing === "mid" ? midDistance : overviewDistance;
    const start = framing === "board" ? new Vector3() : new Vector3(focus[0], focus[1] * 0.8, focus[2]);
    camera.position.copy(BASE_DIRECTION).multiplyScalar(startDistance).add(start);
    camera.lookAt(start);
    controls.current?.target.copy(start);
    // Only on mount: later changes glide in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const ray = new Raycaster();
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY >= 0) return void (wheel.current.aim = null);
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * 2 - 1;
      const y = 1 - ((event.clientY - box.top) / box.height) * 2;
      ray.setFromCamera(new Vector2(x, y), camera);
      wheel.current.aim = zoomAim(ray.ray, figurePositions, controls.current?.target.y ?? 0);
    };
    // Before the controls' own listener, which already moves the camera.
    canvas.addEventListener("wheel", onWheel, { passive: true, capture: true });
    return () => canvas.removeEventListener("wheel", onWheel, { capture: true });
  }, [canvas, camera]);

  // eslint-disable-next-line react-hooks/immutability -- R3F mutates scene objects per frame, outside render
  useFrame(({ clock }, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const now = clock.elapsedTime;
    const state = shot.current;

    // Undo last frame's shake so it never accumulates into the orbit.
    camera.position.sub(appliedShake.current);
    // The same for the lift, so the framing below keeps working from the ground.
    camera.position.setY(camera.position.y - lift.current);
    orbit.target.setY(orbit.target.y - lift.current);

    const film = ({ closeUp, trauma, fovKick }: Shot) => {
      if (closeUp) {
        state.closeUpFactor = closeUp.distance;
        state.closeUpUntil = now + closeUp.seconds;
      }
      if (trauma) state.trauma = Math.max(state.trauma, trauma);
      if (fovKick) state.fovKick = Math.max(state.fovKick, fovKick);
    };
    if (effect && effect !== lastEffect.current) film(shotOf(effect));
    lastEffect.current = effect;
    if (cast && cast.id !== lastCast.current?.id) film(CAST_SHOTS[cast.card.cardId] ?? {});
    lastCast.current = cast;

    if (chase && chase.key !== chased.current.key)
      chased.current = { key: chase.key, until: now + (chase.seconds ?? CHASE_SECONDS) };
    const chasing = chase !== null && now < chased.current.until && !celebrating;
    const closeUp = celebrating || chasing || now < state.closeUpUntil;
    const closeUpFactor = celebrating ? VICTORY_DISTANCE : chasing ? CHASE_DISTANCE : state.closeUpFactor;
    const follow = framing !== "board";
    const tracking = follow || closeUp || quick;
    const goalDistance = closeUp
      ? followDistance * closeUpFactor
      : framing === "close"
        ? followDistance
        : framing === "mid"
          ? midDistance
          : overviewDistance;
    if (Math.abs(goalDistance - lastGoalDistance.current) > 0.01) zooming.current = true;
    // Handed back to the framing: from wherever the viewer had zoomed to.
    if (wasFree.current && !free) zooming.current = true;
    wasFree.current = free;
    lastGoalDistance.current = goalDistance;

    const { goal, offset, step, beforeUpdate } = scratch.current;
    const k = 1 - Math.exp(-delta * FOLLOW_RATE * (quick ? QUICK_RATE : closeUp ? 1.6 : 1));
    const front = spot.current;
    if (spotlight && spotlight.key !== front.key) {
      front.key = spotlight.key;
      if (!free && !celebrating) {
        front.until = now + spotlight.seconds;
        // Chained moves come back to where the viewer had the camera before the first.
        front.restore ??= new Vector3().subVectors(camera.position, orbit.target).normalize();
        front.target.set(spotlight.position[0], spotlight.position[1] + SPOT_HEIGHT, spotlight.position[2]);
        const [wayX, , wayZ] = spotlight.facing;
        front.distance = followDistance * spotlight.distance;
        const flat = Math.hypot(wayX, wayZ) || 1;
        const others = [...figurePositions].filter(([id]) => id !== spotlight.playerId).map(([, place]) => place);
        const turn = clearTurn(front.target, { x: wayX / flat, z: wayZ / flat }, front.distance, others);
        const fx = wayX * Math.cos(turn) + wayZ * Math.sin(turn);
        const fz = wayZ * Math.cos(turn) - wayX * Math.sin(turn);
        const elevation = spotlight.elevation ?? SPOT_ELEVATION;
        front.direction
          .set((fx / flat) * Math.cos(elevation), Math.sin(elevation), (fz / flat) * Math.cos(elevation))
          .normalize();
      }
    }
    const spotting = now < front.until && !free && !celebrating;
    if (spotting) {
      const swing = 1 - Math.exp(-delta * SPOT_RATE);
      orbit.target.lerp(front.target, swing);
      goal.copy(front.target).addScaledVector(front.direction, front.distance);
      camera.position.lerp(goal, swing);
      zooming.current = true;
    } else {
      // On a realm bridge the target rises with the player so they stay framed.
      if (chasing) goal.set(chase.position.x, chase.position.y * 0.8, chase.position.z);
      else {
        // The figure itself as it runs, not its tile jumping one step at a time; the height stays the tile's.
        const live = focusFigure ? figurePositions.get(focusFigure) : undefined;
        goal.set(live ? live.x : focus[0], focus[1] * 0.8, live ? live.z : focus[2]);
        if (!tracking) goal.set(0, 0, 0);
      }
      step.subVectors(goal, orbit.target).multiplyScalar(free ? 0 : k);
      orbit.target.add(step);
      camera.position.add(step);

      if (zooming.current && !free) {
        offset.subVectors(camera.position, orbit.target);
        const distance = offset.length();
        const next = distance + (goalDistance - distance) * k;
        camera.position.copy(orbit.target).add(offset.setLength(next));
        if (Math.abs(goalDistance - next) < 0.05) zooming.current = false;
      }
      // Back round to the angle the viewer had before the front shot.
      if (front.restore && !free) {
        offset.subVectors(camera.position, orbit.target);
        const length = offset.length();
        const direction = offset
          .normalize()
          .lerp(front.restore, 1 - Math.exp(-delta * SPOT_RATE))
          .normalize();
        camera.position.copy(orbit.target).addScaledVector(direction, length);
        if (direction.angleTo(front.restore) < 0.01) front.restore = null;
      } else if (free) front.restore = null;
    }
    const reach = camera.position.distanceTo(orbit.target);
    const { aim, distance: from } = wheel.current;
    // Following someone, the wheel comes in on them unless it points at someone else.
    if (aim && reach < from - 0.001 && !spotting && (free || !follow || (aim.figure && aim.figure !== focusFigure))) {
      step.subVectors(aim.at, orbit.target).multiplyScalar(Math.min(1, (1 - reach / from) * ZOOM_PULL));
      step.y = 0;
      orbit.target.add(step);
      camera.position.add(step);
      if (!free) onFreeLook();
    }
    beforeUpdate.copy(orbit.target);
    orbit.update();
    wheel.current.aim = null;
    wheel.current.distance = camera.position.distanceTo(orbit.target);
    // Only the viewer's own drag moves the target inside the update (a pan): they're looking around.
    if (!free && dragging.current && orbit.target.distanceTo(beforeUpdate) > 0.01) onFreeLook();

    // A front shot already aims at the chest.
    const wanted = spotting ? 0 : closeUpLift(camera.position.distanceTo(orbit.target), followDistance);
    lift.current += (wanted - lift.current) * (1 - Math.exp(-delta * LIFT_RATE));
    camera.position.setY(camera.position.y + lift.current);
    orbit.target.setY(orbit.target.y + lift.current);

    state.trauma = decayTrauma(state.trauma, delta);
    appliedShake.current.set(...shakeOffset(now, state.trauma, shakeScale));
    camera.position.add(appliedShake.current);

    if (camera instanceof PerspectiveCamera) {
      state.fovKick = Math.max(0, state.fovKick - delta * FOV_KICK_DECAY);
      // In real time: the scene's own clock is all but stopped meanwhile.
      const real = performance.now() / 1000;
      const passed = Math.min(0.1, real - lean.current.at);
      lean.current.at = real;
      lean.current.zoom +=
        ((held ? 1 : 0) - lean.current.zoom) * (1 - Math.exp(-passed * (held ? HELD_ZOOM_IN : HELD_ZOOM_OUT)));
      const fov =
        BASE_FOV +
        Math.sin(Math.min(1, state.fovKick) * Math.PI * 0.5) * FOV_KICK_DEGREES -
        lean.current.zoom * HELD_ZOOM_DEGREES;
      if (Math.abs(camera.fov - fov) > 0.01) {
        // eslint-disable-next-line react-hooks/immutability -- R3F mutates scene objects per frame, outside render
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan
      // Drag to move across the board (along it, not the screen), right-drag or two fingers to turn.
      screenSpacePanning={false}
      mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }}
      touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE }}
      enableDamping
      autoRotate={celebrating}
      autoRotateSpeed={1.1}
      minDistance={followDistance * MIN_ZOOM}
      maxDistance={overviewDistance * 1.4}
      minPolarAngle={0.3}
      maxPolarAngle={1.2}
      onStart={() => {
        zooming.current = false;
        dragging.current = true;
      }}
      onEnd={() => {
        dragging.current = false;
      }}
    />
  );
}
