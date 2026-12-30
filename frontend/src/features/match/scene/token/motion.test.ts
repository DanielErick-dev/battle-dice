import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { TILE_PITCH, type Vec3 } from "@/features/shared/board/boardLayout";
import {
  advanceMotion,
  ARRIVE_SECONDS,
  BASE_Y,
  createTokenMotion,
  followTarget,
  headingOf,
  LEAP_SECONDS,
  MAX_RUN_DISTANCE,
  nextSegment,
  SLIDE_DISTANCE,
  runPace,
  smoothFollow,
  turnTowards,
  type Waypoint,
} from "./motion";

const ALONG_X: Vec3 = [1, 0, 0];

function waypoint(to: Vector3, overrides: Partial<Waypoint> = {}): Waypoint {
  return { to, travel: "walk", seated: false, arriving: false, path: ALONG_X, ...overrides };
}

describe("the segment to the next waypoint", () => {
  const origin = new Vector3();
  const nextTile = new Vector3(TILE_PITCH, 0, 0);

  it("runs one tile in one playback step", () => {
    const segment = nextSegment(origin, waypoint(nextTile));
    expect(segment?.motion).toBe("run");
    expect(segment?.duration).toBeCloseTo(DEFAULT_TIMINGS.stepMs / 1000);
  });

  it("doesn't brake a short shuffle at the end of a walk", () => {
    const segment = nextSegment(origin, waypoint(new Vector3(TILE_PITCH * 0.3, 0, 0), { arriving: true }));
    expect(segment).toMatchObject({ motion: "run", arriving: false });
  });

  it("eases the walk's last tile out over the arrival time", () => {
    const segment = nextSegment(origin, waypoint(nextTile, { arriving: true }));
    expect(segment).toMatchObject({ motion: "run", arriving: true, duration: ARRIVE_SECONDS });
  });

  it("leaps a teleport, and any move too long to run", () => {
    expect(nextSegment(origin, waypoint(nextTile, { travel: "teleport", arriving: true }))?.motion).toBe("leap");
    const far = new Vector3(MAX_RUN_DISTANCE + 0.1, 0, 0);
    const segment = nextSegment(origin, waypoint(far));
    expect(segment?.motion).toBe("leap");
    expect(segment?.duration).toBeGreaterThan(LEAP_SECONDS);
  });

  it("slides a seated figure over on its own tile, but never on a teleport or dash", () => {
    const aside = new Vector3(SLIDE_DISTANCE / 2, 0, 0);
    expect(nextSegment(origin, waypoint(aside, { seated: true }))?.motion).toBe("slide");
    expect(nextSegment(origin, waypoint(aside, { seated: true, travel: "teleport" }))?.motion).toBe("leap");
    expect(nextSegment(origin, waypoint(aside, { seated: true, travel: "dash" }))?.motion).toBe("dash");
  });

  it("is a dash when dashing, even far and teleporting", () => {
    const far = new Vector3(TILE_PITCH * 5, 0, 0);
    expect(nextSegment(origin, waypoint(far, { travel: "dash" }))?.motion).toBe("dash");
  });

  it("has none without a waypoint", () => {
    expect(nextSegment(origin, undefined)).toBeNull();
  });

  it("takes a dragged tile at the drag's own pace, not a run's", () => {
    const dragged = nextSegment(origin, waypoint(nextTile, { dragSeconds: 0.46 }));
    expect(dragged).toMatchObject({ motion: "run", duration: 0.46, arriving: false });
  });
});

describe("following the target", () => {
  it("places the figure on its first target, facing along the path, then queues new ones", () => {
    const motion = createTokenMotion();
    const position = new Vector3();
    const next = { travel: "walk", seated: false, arriving: false } as const;
    followTarget(motion, position, [2, 1, 3], [0, 0, 1], next);
    expect(position.toArray()).toEqual([2, 1 + BASE_Y, 3]);
    expect(motion.heading).toBe(0);
    expect(motion.waypoints).toHaveLength(0);

    followTarget(motion, position, [2, 1, 3], [0, 0, 1], next);
    expect(motion.waypoints).toHaveLength(0);
    followTarget(motion, position, [4, 1, 3], [1, 0, 0], next);
    expect(motion.waypoints).toHaveLength(1);
    expect(motion.waypoints[0]?.to.toArray()).toEqual([4, 1 + BASE_Y, 3]);
  });
});

describe("advancing along a segment", () => {
  function started(to: Vec3, path: Vec3, next: Partial<Waypoint> = {}) {
    const motion = createTokenMotion();
    const position = new Vector3();
    followTarget(motion, position, [0, 0, 0], [0, 0, 1], { travel: "walk", seated: false, arriving: false });
    followTarget(motion, position, to, path, { travel: "walk", seated: false, arriving: false, ...next });
    return { motion, position };
  }

  it("runs at a steady pace, facing where it goes, and ends facing along the path once no step follows", () => {
    const { motion, position } = started([TILE_PITCH, 0, 0], [0, 0, 1]);
    const duration = DEFAULT_TIMINGS.stepMs / 1000;
    const frame = advanceMotion(motion, position, duration / 2);
    expect(frame).toMatchObject({ travelling: true, settled: false });
    expect(position.x).toBeCloseTo(TILE_PITCH / 2);
    expect(motion.heading).toBeCloseTo(Math.PI / 2);

    const last = advanceMotion(motion, position, duration);
    expect(last).toMatchObject({ travelling: true, settled: false });
    expect(last.segment?.progress).toBe(1);
    expect(advanceMotion(motion, position, 1)).toMatchObject({ travelling: false, settled: true });
    expect(position.x).toBeCloseTo(TILE_PITCH);
    expect(motion.heading).toBe(0);
  });

  it("slows onto the last tile of a walk", () => {
    const { motion, position } = started([TILE_PITCH, 0, 0], ALONG_X, { arriving: true });
    advanceMotion(motion, position, ARRIVE_SECONDS / 2);
    expect(position.x).toBeCloseTo(TILE_PITCH * 0.75);
  });

  it("arcs a leap over the straight line and lands facing along the path", () => {
    const { motion, position } = started([TILE_PITCH, 0, 0], [0, 0, -1], { travel: "teleport" });
    const segment = nextSegment(new Vector3(), waypoint(new Vector3(TILE_PITCH, 0, 0), { travel: "teleport" }));
    advanceMotion(motion, position, (segment?.duration ?? 0) / 2);
    expect(position.x).toBeCloseTo(TILE_PITCH / 2);
    expect(position.y).toBeCloseTo(BASE_Y + 1 + TILE_PITCH * 0.12);
    expect(motion.heading).toBeCloseTo(Math.PI);
  });

  it("keeps the heading through a seated slide", () => {
    const { motion, position } = started([SLIDE_DISTANCE / 2, 0, 0], ALONG_X, { seated: true });
    advanceMotion(motion, position, 1);
    expect(motion.heading).toBe(0);
  });
});

describe("headings", () => {
  it("faces +z at 0 and has none straight up", () => {
    expect(headingOf([0, 0, 1])).toBe(0);
    expect(headingOf([1, 0, 0])).toBeCloseTo(Math.PI / 2);
    expect(headingOf([0, 1, 0])).toBeNull();
  });

  it("turns the short way round", () => {
    expect(turnTowards(Math.PI * 0.9, -Math.PI * 0.9, 1)).toBeCloseTo(Math.PI * 1.1);
    expect(turnTowards(0, 1, 0.5)).toBeCloseTo(0.5);
  });
});

describe("a late playback step", () => {
  it("keeps the run going for a moment instead of standing, then settles", () => {
    const motion = createTokenMotion();
    const position = new Vector3();
    followTarget(motion, position, [0, 0, 0], [1, 0, 0], { travel: "walk", seated: false, arriving: false });
    followTarget(motion, position, [TILE_PITCH, 0, 0], [1, 0, 0], { travel: "walk", seated: false, arriving: false });
    advanceMotion(motion, position, 5);
    const waiting = advanceMotion(motion, position, 0.1);
    expect(waiting.settled).toBe(false);
    expect(waiting.segment?.motion).toBe("run");
    expect(advanceMotion(motion, position, 1).settled).toBe(true);
  });

  it("runs faster while tiles are queued behind the current one", () => {
    const motion = createTokenMotion();
    const position = new Vector3();
    const walk = { travel: "walk", seated: false, arriving: false } as const;
    followTarget(motion, position, [0, 0, 0], [1, 0, 0], walk);
    followTarget(motion, position, [TILE_PITCH, 0, 0], [1, 0, 0], walk);
    followTarget(motion, position, [TILE_PITCH * 2, 0, 0], [1, 0, 0], walk);
    const alone = nextSegment(new Vector3(), {
      to: new Vector3(TILE_PITCH, 0, 0),
      path: [1, 0, 0],
      ...walk,
    });
    expect(advanceMotion(motion, position, 0).segment?.duration).toBeLessThan(alone?.duration ?? 0);
  });
});

describe("the drawn figure easing after its exact place", () => {
  const walkOneTile = () => {
    const motion = createTokenMotion();
    const exact = new Vector3();
    followTarget(motion, exact, [0, 0, 0], ALONG_X, { travel: "walk", seated: false, arriving: false });
    const shown = exact.clone();
    followTarget(motion, exact, [TILE_PITCH, 0, 0], ALONG_X, { travel: "walk", seated: false, arriving: false });
    return { motion, exact, shown };
  };

  it("trails behind on a run and keeps running until it catches up, then stands", () => {
    const { motion, exact, shown } = walkOneTile();
    let frame = smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 0.1), 0.1);
    expect(shown.x).toBeLessThan(exact.x);
    expect(frame.travelling).toBe(true);
    for (let i = 0; i < 120 && !frame.settled; i++) {
      frame = smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 1 / 60), 1 / 60);
    }
    expect(frame.settled).toBe(true);
    expect(shown.x).toBe(exact.x);
    expect(frame.segment).toBeNull();
  });

  it("follows a leap exactly", () => {
    const motion = createTokenMotion();
    const exact = new Vector3();
    followTarget(motion, exact, [0, 0, 0], ALONG_X, { travel: "walk", seated: false, arriving: false });
    const shown = exact.clone();
    followTarget(motion, exact, [10, 0, 0], ALONG_X, { travel: "teleport", seated: false, arriving: false });
    smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 0.2), 0.2);
    expect(shown.equals(exact)).toBe(true);
  });

  it("doesn't jump ahead when a leap starts while it still trails a run", () => {
    const { motion, exact, shown } = walkOneTile();
    smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 0.1), 0.1);
    const gap = exact.x - shown.x;
    expect(gap).toBeGreaterThan(0.1);
    followTarget(motion, exact, [10, 0, 0], ALONG_X, { travel: "teleport", seated: false, arriving: false });
    const from = shown.clone();
    smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 1 / 60), 1 / 60);
    expect(shown.distanceTo(from)).toBeLessThan(gap);
  });

  it("faces where the drawn figure moves", () => {
    const { motion, exact, shown } = walkOneTile();
    shown.set(0, 0, -1);
    smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 0.05), 0.05);
    // Coming in from behind on z as well as along x: the heading leans towards +z, unlike the path's straight +x.
    expect(motion.heading).toBeLessThan(Math.PI / 2);
  });

  it("ends facing along the path after coming in at an angle", () => {
    const { motion, exact, shown } = walkOneTile();
    shown.set(0, 0, -1);
    let frame = smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 0.05), 0.05);
    for (let i = 0; i < 200 && !frame.settled; i++) {
      frame = smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 1 / 60), 1 / 60);
    }
    expect(motion.heading).toBeCloseTo(headingOf(ALONG_X)!);
  });

  it("steps aside on its own tile without turning", () => {
    const motion = createTokenMotion();
    const exact = new Vector3();
    const walk = { travel: "walk", seated: false, arriving: false } as const;
    followTarget(motion, exact, [0, 0, 0], ALONG_X, walk, 5);
    const shown = exact.clone();
    followTarget(motion, exact, [0, 0, SLIDE_DISTANCE / 2], ALONG_X, walk, 5);
    for (let i = 0; i < 60; i++) {
      smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 1 / 60), 1 / 60);
      expect(motion.heading).toBeCloseTo(headingOf(ALONG_X)!);
    }
  });

  it("turns towards a short step that still reaches the next tile", () => {
    const motion = createTokenMotion();
    const exact = new Vector3();
    const walk = { travel: "walk", seated: false, arriving: false } as const;
    followTarget(motion, exact, [0, 0, 0], ALONG_X, walk, 5);
    const shown = exact.clone();
    followTarget(motion, exact, [0, 0, SLIDE_DISTANCE / 2], ALONG_X, walk, 6);
    smoothFollow(motion, shown, exact, advanceMotion(motion, exact, 1 / 60), 1 / 60);
    expect(motion.heading).toBeCloseTo(headingOf([0, 0, 1])!);
  });
});

describe("the run's pace", () => {
  it("matches the drawn speed, within limits", () => {
    const full = TILE_PITCH / (DEFAULT_TIMINGS.stepMs / 1000);
    expect(runPace(full)).toBeCloseTo(1);
    expect(runPace(full * 0.7)).toBeCloseTo(0.7);
    expect(runPace(0)).toBe(0.35);
    expect(runPace(full * 3)).toBe(1.15);
  });
});
