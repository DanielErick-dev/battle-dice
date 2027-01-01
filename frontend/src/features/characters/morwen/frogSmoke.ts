import { useMemo, useRef } from "react";
import { Color, Vector3, type Mesh } from "three";
import type { FrogFire } from "@/game/domain/characters/morwen/types";
import { useDisposable } from "../shared/disposal";
import type { BeastAct } from "./beastAct";
import { Drift, type Puff } from "./drift";

const SMOKE = 64;
const FLECKS = 110;
/** Puffs of smoke and flecks of fire it gives off a second while ablaze. */
const SMOKE_RATE = 15;
const FLECK_RATE = 22;
/** What a torn-off fire looks like in the air: pieces of itself. */
const FIRE: Record<FrogFire, readonly [Color, Color]> = {
  scarlet: [new Color("#ffb347").multiplyScalar(2.4), new Color("#d4300a").multiplyScalar(1.3)],
  black: [new Color("#a3121c").multiplyScalar(1.5), new Color("#090103")],
};
const SOOT_LIT = new Color("#57504b");
const SOOT_DARK = new Color("#0e0b0b");
/** Her magic, as it winds round the frog and wrings the fire off. */
const MAGIC_LIT = new Color("#ff3b52").multiplyScalar(1.7);
const MAGIC_DARK = new Color("#5c0614");
const MAGIC = 46;
/** Seconds into her spell's act: her magic winding up, the fire coming off. */
const WINDS = [0, 0.5] as const;
const TEARS = [0.35, 1.0] as const;

/** One frame of the frog as the smoke sees it. */
export interface Smoking {
  place: Vector3;
  lift: number;
  size: number;
  heading: number;
  power: number;
  torn: number;
  /** Which hop of its flight it is on; null when it isn't fleeing. */
  hop: number | null;
  act: BeastAct["act"] | null;
  age: number;
  dying: number;
  /** Where Morwen stands, for the fire to fly off to. */
  owner: Vector3 | null;
  delta: number;
  now: number;
}

/** What a burning frog leaves in the air: smoke along its way, flecks of fire, her magic, and its own ash. */
export function useFrogSmoke(fire: FrogFire | null): { meshes: readonly Mesh[]; step: (frame: Smoking) => void } {
  const smoke = useDisposable(useMemo(() => new Drift(SMOKE, SOOT_LIT, SOOT_DARK), []));
  const magic = useDisposable(useMemo(() => new Drift(MAGIC, MAGIC_LIT, MAGIC_DARK), []));
  const flecks = useDisposable(useMemo(() => new Drift(FLECKS, ...FIRE[fire ?? "scarlet"]), [fire]));
  const owed = useRef({ smoke: 0, flecks: 0, magic: 0, hop: null as number | null });
  return useMemo(() => {
    const meshes = [smoke.mesh, flecks.mesh, magic.mesh];
    const step = (frame: Smoking) => {
      const { place, lift, size, power, torn, hop, act, age, dying, owner, delta, now } = frame;
      const due = owed.current;
      const around = (spread: number, up: number): [number, number, number] => {
        const turn = Math.random() * Math.PI * 2;
        const out = Math.sqrt(Math.random()) * spread * size;
        return [place.x + Math.cos(turn) * out, place.y + lift + up * size, place.z + Math.sin(turn) * out];
      };
      /** As many of `make` as `rate` a second comes to since the last frame. */
      const pour = (into: Drift, key: "smoke" | "flecks" | "magic", rate: number, make: () => Puff) => {
        due[key] += rate * delta;
        for (; due[key] >= 1; due[key]--) into.let(make());
      };

      const ablaze = Math.min(1.3, power) * (1 - torn);
      pour(smoke, "smoke", SMOKE_RATE * ablaze, () => ({
        at: around(0.7, 1.5 + Math.random() * 0.7),
        velocity: [0.35 + (Math.random() - 0.5) * 0.4, 1.3 + Math.random() * 0.7, (Math.random() - 0.5) * 0.4],
        seconds: 1.5 + Math.random() * 0.9,
        size: [0.5 * size, (1.7 + Math.random() * 0.8) * size],
        alpha: 0.5,
      }));
      pour(flecks, "flecks", FLECK_RATE * ablaze, () => ({
        at: around(0.95, 0.5 + Math.random() * 1.4),
        velocity: [(Math.random() - 0.5) * 1.1, 1.6 + Math.random() * 1.8, (Math.random() - 0.5) * 1.1],
        seconds: 0.5 + Math.random() * 0.6,
        size: [0.13 * size, 0.03 * size],
        alpha: 0.95,
      }));

      // Each landing knocks burning bits off it and dust out from under it.
      if (hop !== due.hop) {
        if (hop !== null && hop > 0) thud(smoke, flecks, place, size);
        due.hop = hop;
      }

      if (act === "douse") {
        if (age > WINDS[0] && age < WINDS[1])
          pour(magic, "magic", 80, () => ({
            at: ring(place, 1.25 * size, Math.random() * 0.5 * size),
            velocity: [0, 3.4 * size, 0],
            seconds: 0.75,
            size: [0.42 * size, 0.16 * size],
            alpha: 0.85,
            swirl: 1.25,
            round: [place.x, place.z],
          }));
        if (age > TEARS[0] && age < TEARS[1]) {
          const away = owner ? new Vector3().subVectors(owner, place).setY(0).normalize() : new Vector3();
          pour(flecks, "flecks", 120, () => ({
            at: ring(place, (0.25 + Math.random() * 0.7) * size, (0.7 + torn * 1.9 + Math.random() * 0.6) * size),
            velocity: [0, 2.6 + Math.random(), 0],
            seconds: 0.95 + Math.random() * 0.35,
            size: [(0.5 + Math.random() * 0.35) * size, 0.1 * size],
            alpha: 1,
            swirl: 1.1,
            round: [place.x, place.z],
            pull: [away.x * 30, -2.5, away.z * 30],
          }));
        }
        // Steam off the singed hide.
        if (age > 0.9 && age < 2.1)
          pour(smoke, "smoke", 16, () => ({
            at: around(0.75, 1.1 + Math.random() * 0.6),
            velocity: [(Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3],
            seconds: 1.1 + Math.random() * 0.5,
            size: [0.3 * size, 1.1 * size],
            alpha: 0.28,
          }));
      }

      // Eaten away from the top down, its ash carried off by the wind.
      if (dying > 0 && dying < 1)
        pour(smoke, "smoke", 46, () => ({
          at: around(0.9, (1 - dying) * 1.7 + Math.random() * 0.4),
          velocity: [0.7 + Math.random() * 0.8, 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 0.7],
          seconds: 0.9 + Math.random() * 0.8,
          size: [0.22 * size, (0.7 + Math.random() * 0.6) * size],
          alpha: 0.7,
        }));
      smoke.step(delta, now);
      flecks.step(delta, now);
      magic.step(delta, now);
    };
    return { meshes, step };
  }, [smoke, flecks, magic]);
}

function ring(place: Vector3, out: number, up: number): [number, number, number] {
  const turn = Math.random() * Math.PI * 2;
  return [place.x + Math.cos(turn) * out, place.y + up, place.z + Math.sin(turn) * out];
}

function thud(smoke: Drift, flecks: Drift, place: Vector3, size: number): void {
  for (let index = 0; index < 7; index++) {
    const turn = ((index + Math.random() * 0.6) / 7) * Math.PI * 2;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    smoke.let({
      at: [place.x + x * 0.6 * size, place.y + 0.2 * size, place.z + z * 0.6 * size],
      velocity: [x * 2.2 * size, 0.5, z * 2.2 * size],
      seconds: 0.7 + Math.random() * 0.3,
      size: [0.4 * size, 1.3 * size],
      alpha: 0.45,
    });
    flecks.let({
      at: [place.x + x * 0.5 * size, place.y + 0.4 * size, place.z + z * 0.5 * size],
      velocity: [x * 3.2, 2.4 + Math.random() * 1.6, z * 3.2],
      seconds: 0.6 + Math.random() * 0.3,
      size: [0.2 * size, 0.04 * size],
      alpha: 1,
      pull: [0, -7, 0],
    });
  }
}
