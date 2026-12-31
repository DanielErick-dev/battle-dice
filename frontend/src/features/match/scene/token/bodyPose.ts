import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { easeInOut } from "./motion";

const HOP_HEIGHT = 0.9;
/** Sent flying without a knocked clip: how far back the figure reels (radians). */
const KNOCKED_TILT = 0.9;
const SINK_DEPTH = FIGURE_HEIGHT * 1.1;

/** A number 0 to 1 fixed for each player, so no two figures breathe in step. */
export function idleSeed(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) hash = (hash * 31 + id.charCodeAt(index)) % 1000;
  return hash / 1000;
}

/** What shapes the body this frame: the act's pose, the hit's flinch, its weight and how long it has stood still. */
export interface BodyPoseInput {
  now: number;
  /** The player's idleSeed. */
  own: number;
  yaw: number;
  /** Height of a hop through a portal. */
  hop: number;
  spin: number;
  sunk: number;
  lunge: number;
  /** 1 as it is, down to 0 as a portal swallows it. */
  through: number;
  reel: number;
  flinch: { dip: number; stagger: number; lean: number };
  inertia: { pitch: number; roll: number };
  /** 0 moving to 1 standing idle: breathing and weight shifts fade in with it. */
  stillness: number;
}

export interface BodyPose {
  position: [number, number, number];
  /** Applied in YXZ order: facing, then the tilt back. */
  rotation: [number, number, number];
  scale: [number, number, number];
}

/** Where the figure sits within its token: hop and spin, sinking, lunges and hits, leaning into its weight, breathing. */
export function bodyPose(input: BodyPoseInput): BodyPose {
  const { now, own, yaw, hop, spin, sunk, lunge, through, reel, flinch, inertia, stillness } = input;
  // A hit pushes the figure back along its facing, against any lunge.
  const forward = lunge - flinch.stagger;
  const breath = Math.sin(now * 1.7 + own * 6) * 0.007 * stillness;
  const sway = (Math.sin(now * 0.31 + own * 11) * 0.6 + Math.sin(now * 0.53 + own * 3) * 0.4) * stillness;
  return {
    position: [
      Math.sin(yaw) * forward,
      Math.sin(Math.PI * spin) * HOP_HEIGHT +
        hop -
        sunk * SINK_DEPTH -
        flinch.dip +
        (1 - through) * FIGURE_HEIGHT * 0.5,
      Math.cos(yaw) * forward,
    ],
    rotation: [
      -reel * KNOCKED_TILT - flinch.lean + inertia.pitch,
      yaw + easeInOut(spin) * Math.PI * 2,
      -inertia.roll + sway * 0.014,
    ],
    scale: [(1 - breath * 0.4) * through, (1 + breath) * through, (1 - breath * 0.4) * through],
  };
}
