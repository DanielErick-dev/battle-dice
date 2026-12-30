/** Where a figure is on its way between tiles: its queue of waypoints, the segment it's on and its heading. */
import { MathUtils, Vector3 } from "three";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { TILE_HEIGHT, TILE_PITCH, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";

/** How the view sends the figure to its next tile; a dash wins over a teleport. */
type Travel = "walk" | "teleport" | "gate" | "dash";

export interface Waypoint {
  to: Vector3;
  travel: Travel;
  /** Seated when sent there: a shift on its own tile slides the chair over instead of a run. */
  seated: boolean;
  /** The walk ends there: the run slows to a stop on the way, over this many seconds. */
  arriving: boolean;
  arriveSeconds?: number;
  /** Dragged there rather than running: the whole tile takes this long. */
  dragSeconds?: number;
  /** Path direction at `to`. */
  path: Vec3;
  /** A shift on the tile it already stands on (making room), not a step to another tile. */
  nudge?: boolean;
}

interface SegmentBase {
  from: Vector3;
  to: Vector3;
  path: Vec3;
  nudge?: boolean;
  progress: number;
  duration: number;
}

/** A slide makes room on its own tile, without getting up or turning (seated on its chair). */
export type Segment =
  (SegmentBase & { motion: "run"; arriving: boolean }) | (SegmentBase & { motion: "leap" | "gate" | "dash" | "slide" });

interface TokenMotion {
  /** The last target followed, as a key; null until the figure is first placed. */
  lastTarget: string | null;
  /** The tile that target was on. */
  lastTile: number | null;
  waypoints: Waypoint[];
  segment: Segment | null;
  /** Angle round the vertical the figure turns to (0 = +z). */
  heading: number | null;
  /** Seconds left to keep running in place after a mid-walk tile, waiting on the playback's next step. */
  awaiting: number;
  /** The run just finished, reported as the segment while awaiting so the pose keeps its stride. */
  lastRun: Segment | null;
  /** How far the drawn figure trails its exact place (see smoothFollow). */
  lag: Vector3;
}

/** What the motion did this frame, for the pose that goes with it. */
export interface MotionFrame {
  /** The segment it was on this frame, also when it just ended. */
  segment: Segment | null;
  /** Still on a segment after this frame. */
  travelling: boolean;
  /** No segment and no waypoints left: standing on its tile. */
  settled: boolean;
}

/** A seated figure making room on its own tile: as far as that can be, and how long it takes. */
export const SLIDE_DISTANCE = TILE_SIZE * 0.8;
const SLIDE_SECONDS = 0.4;
/** One tile per playback step, so steps chain seamlessly. */
const RUN_SPEED = TILE_PITCH / (DEFAULT_TIMINGS.stepMs / 1000);
/** How long a run keeps its stride when the next step is late (a slow frame, a timer's jitter) before standing. */
const AWAIT_SECONDS = 0.35;
/** Each tile already queued behind the one being run speeds it up by this share, so the figure catches up. */
const CATCH_UP = 0.35;
/** The last tile of a walk, eased out from about the run's speed to a stop. */
export const ARRIVE_SECONDS = DEFAULT_TIMINGS.arriveMs / 1000;
const DASH_SPEED = TILE_PITCH / (DEFAULT_TIMINGS.dashStepMs / 1000);
export const LEAP_SECONDS = 0.55;
/** Unseen from one portal to the other, only the camera makes the trip. */
const GATE_SECONDS = 0.95;
const LEAP_SECONDS_PER_UNIT = 0.03;
/** Longer moves are never run, even without a teleport (e.g. restart). */
export const MAX_RUN_DISTANCE = TILE_PITCH * 1.5;
/** On top of its tile, wherever the tile sits (realm tracks float or sink). */
export const BASE_Y = TILE_HEIGHT / 2;

export function createTokenMotion(): TokenMotion {
  return {
    lastTarget: null,
    lastTile: null,
    waypoints: [],
    segment: null,
    heading: null,
    awaiting: 0,
    lastRun: null,
    lag: new Vector3(),
  };
}

/** Places the figure on its first target, then queues each new target as a waypoint. */
export function followTarget(
  motion: TokenMotion,
  position: Vector3,
  target: Vec3,
  path: Vec3,
  next: Pick<Waypoint, "travel" | "seated" | "arriving" | "arriveSeconds" | "dragSeconds">,
  tile?: number,
): void {
  const key = target.join(",");
  if (motion.lastTarget === null) {
    position.set(target[0], target[1] + BASE_Y, target[2]);
    motion.heading = headingOf(path) ?? 0;
  } else if (motion.lastTarget !== key) {
    const to = new Vector3(target[0], target[1] + BASE_Y, target[2]);
    motion.waypoints.push({ to, path: [...path], nudge: tile !== undefined && tile === motion.lastTile, ...next });
  }
  motion.lastTarget = key;
  motion.lastTile = tile ?? null;
}

/** Moves the figure `delta` seconds along its segment, taking the next waypoint when it has none. */
export function advanceMotion(motion: TokenMotion, position: Vector3, delta: number): MotionFrame {
  if (!motion.segment && motion.waypoints.length > 0) {
    motion.segment = nextSegment(position, motion.waypoints.shift());
    if (motion.segment?.motion === "run") motion.segment.duration /= 1 + CATCH_UP * motion.waypoints.length;
  }
  const current = motion.segment;
  if (current) motion.awaiting = 0;
  else motion.awaiting = Math.max(0, motion.awaiting - delta);
  if (current) {
    if (current.progress === 0 && current.motion !== "slide" && !isNudge(current)) {
      // A leap lands facing along the path, not back towards where it came from.
      const direction: Vec3 =
        current.motion === "leap" || current.motion === "gate"
          ? current.path
          : [current.to.x - current.from.x, 0, current.to.z - current.from.z];
      motion.heading = headingOf(direction) ?? motion.heading;
    }
    current.progress = Math.min(1, current.progress + delta / current.duration);
    placeAlong(current, position);
    if (current.progress >= 1) {
      motion.segment = null;
      if (current.motion === "run") {
        motion.lastRun = current;
        if (!current.arriving) motion.awaiting = AWAIT_SECONDS;
      }
      // Come to rest facing along the path (after being pushed back, too).
      if (motion.waypoints.length === 0 && current.motion !== "slide") {
        motion.heading = headingOf(current.path) ?? motion.heading;
      }
    }
  }
  return {
    segment: current ?? (motion.awaiting > 0 ? motion.lastRun : null),
    travelling: motion.segment !== null || motion.awaiting > 0,
    settled: motion.segment === null && motion.waypoints.length === 0 && motion.awaiting === 0,
  };
}

/** The segment from `from` to the waypoint: a slide, a run (eased to a stop when arriving), a leap or a dash. */
export function nextSegment(from: Vector3, waypoint: Waypoint | undefined): Segment | null {
  if (!waypoint) return null;

  const distance = from.distanceTo(waypoint.to);
  const base = {
    from: from.clone(),
    to: waypoint.to,
    path: waypoint.path,
    nudge: waypoint.nudge ?? false,
    progress: 0,
  };
  // A dash goes straight through, even round a track's bends.
  if (waypoint.seated && waypoint.travel === "walk" && distance < SLIDE_DISTANCE) {
    return { ...base, motion: "slide", duration: SLIDE_SECONDS };
  }
  switch (waypoint.travel) {
    case "dash":
      return { ...base, motion: "dash", duration: Math.max(distance / DASH_SPEED, 0.01) };
    case "teleport":
      return leap(base, distance);
    case "gate":
      return { ...base, motion: "gate", duration: GATE_SECONDS };
    case "walk":
      if (distance > MAX_RUN_DISTANCE) return leap(base, distance);
      // Only a tile's worth of running brakes; a short shuffle (making room, stepping up to someone) doesn't.
      const arriving = waypoint.arriving && distance >= TILE_PITCH * 0.5;
      return {
        ...base,
        motion: "run",
        duration: arriving
          ? (waypoint.arriveSeconds ?? ARRIVE_SECONDS)
          : (waypoint.dragSeconds ?? Math.max(distance / RUN_SPEED, 0.01)),
        arriving,
      };
  }
}

function leap(base: Omit<SegmentBase, "duration">, distance: number): Segment {
  return { ...base, motion: "leap", duration: LEAP_SECONDS + distance * LEAP_SECONDS_PER_UNIT };
}

function placeAlong(segment: Segment, position: Vector3): void {
  switch (segment.motion) {
    case "leap": {
      const height = 1 + segment.from.distanceTo(segment.to) * 0.12;
      position.lerpVectors(segment.from, segment.to, easeInOut(segment.progress));
      // Arcs over the straight line between the two tiles' tops, whatever their heights.
      position.y += Math.sin(Math.PI * segment.progress) * height;
      return;
    }
    case "run": {
      const eased = segment.arriving ? 1 - (1 - segment.progress) ** 2 : segment.progress;
      position.lerpVectors(segment.from, segment.to, eased);
      return;
    }
    case "gate":
      position.lerpVectors(segment.from, segment.to, easeInOut(segment.progress));
      return;
    case "dash":
    case "slide":
      position.lerpVectors(segment.from, segment.to, segment.progress);
      return;
  }
}

/** How fast the drawn figure closes on its exact place along the path: lower rounds corners wider and brakes softer. */
const FOLLOW_RATE = 11;
/** Closer than this to its exact place, the figure counts as arrived. */
const FOLLOW_SNAP = 0.02;

/** A leap, dash or slide starting while the figure still trails its run closes the gap this much faster. */
const CATCH_UP_RATE = 26;
const before = new Vector3();
const moved = new Vector3();

/** Eases the drawn position after the exact one on runs and holds the run pose meanwhile (see the scene README). */
export function smoothFollow(
  motion: TokenMotion,
  shown: Vector3,
  exact: Vector3,
  frame: MotionFrame,
  delta: number,
): MotionFrame {
  const kind = frame.segment?.motion;
  if (kind === "leap" || kind === "dash" || kind === "slide" || (!frame.segment && !motion.lastRun)) {
    // Their own curves, kept exactly, with any gap left from a run fading out instead of jumping.
    if (kind) motion.lastRun = null;
    motion.lag.multiplyScalar(Math.exp(-delta * CATCH_UP_RATE));
    if (motion.lag.lengthSq() < FOLLOW_SNAP ** 2) motion.lag.set(0, 0, 0);
    shown.copy(exact).add(motion.lag);
    return frame;
  }
  before.copy(shown);
  shown.lerp(exact, 1 - Math.exp(-delta * FOLLOW_RATE));
  // Faces where the drawn figure goes, not the path ahead of it, so it doesn't turn before reaching a corner.
  moved.subVectors(shown, before);
  const nudged = frame.segment ? isNudge(frame.segment) : false;
  if (!nudged && moved.x ** 2 + moved.z ** 2 > 1e-8) motion.heading = Math.atan2(moved.x, moved.z);
  if (shown.distanceToSquared(exact) < FOLLOW_SNAP ** 2) shown.copy(exact);
  motion.lag.subVectors(shown, exact);
  if (motion.lag.lengthSq() === 0) {
    if (frame.settled) {
      // Caught up and still: back to facing along the path, not the way a nudge on its own tile went.
      const path = frame.segment?.path ?? motion.lastRun?.path;
      if (path) motion.heading = headingOf(path) ?? motion.heading;
      motion.lastRun = null;
    }
    return frame;
  }
  if (frame.segment) return frame;
  return { segment: motion.lastRun, travelling: true, settled: false };
}

/** Stepping aside on its own tile (making room for someone): done without turning round. */
function isNudge(segment: Segment): boolean {
  return segment.motion === "run" && segment.nudge === true;
}

/** Legs slow with the drawn figure as it eases into a stop, so the feet don't slide; never quite still nor racing. */
export function runPace(drawnSpeed: number): number {
  return Math.min(1.15, Math.max(0.35, drawnSpeed / RUN_SPEED));
}

/** Angle round the vertical facing along `direction` (models face +z); null if it's straight up or down. */
export function headingOf([x, , z]: Vec3): number | null {
  if (Math.hypot(x, z) < 1e-4) return null;
  return Math.atan2(x, z);
}

/** Eases an angle towards a target the short way round. */
export function turnTowards(angle: number, target: number, amount: number): number {
  const difference = MathUtils.euclideanModulo(target - angle + Math.PI, Math.PI * 2) - Math.PI;
  return angle + difference * Math.min(1, amount);
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
