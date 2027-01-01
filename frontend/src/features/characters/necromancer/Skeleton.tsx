"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Vector3, type Group } from "three";
import { TILE_PITCH, type Vec3 } from "@/features/shared/board/boardLayout";
import { triggerClock } from "@/features/shared/three/triggerClock";
import { useCreatureRig } from "../core/creatureRig";
import { BeastShadow } from "../morwen/BeastShadow";
import { createProwler, facingTo, prowl, turned } from "../morwen/prowl";
import { ramp, smoothstep } from "../shared/easing";
import { DEAD_MS, duelClip, MERGE_LIFT } from "./deadTiming";
import { DEAD_EYES, DEAD_SCALE, IVORY, SOUL_LIGHT, WILD_EYES } from "./graveLook";
import { GraveBurst } from "./GraveBurst";

/** What the skeletons named in `ids` are doing right now; a new id starts it over. */
export interface DeadAct {
  id: number;
  act: "rise" | "duel" | "crumble" | "merge";
  ids: readonly string[];
  /** Whoever fights one of them, or whose Colossus they become. */
  playerId?: string;
  won?: boolean;
}

type DeadClip = "idle" | "walk" | "run" | "attack" | "rise" | "crumble";

/** Further than this from where it should be it gets up there instead of walking (a swapped body). */
const TOO_FAR = TILE_PITCH * 4;
/** The rise and crumble clips' own seconds. */
const RISE_SECONDS = 2;
const CRUMBLE_SECONDS = 1.3;
/** Several rise one after another, this far apart. */
const RISE_STAGGER = 0.14;
const SINK_SECONDS = 0.45;
const watched = new Vector3();
const goal = new Vector3();

interface SkeletonProps {
  id: string;
  /** Where it stands on its tile, and which way it looks with no one to face. */
  spot: Vec3;
  heading: number;
  /** Whoever shares its tile. */
  watches: string | null;
  figures: ReadonlyMap<string, Vector3>;
  /** Filled with where each one stands. */
  standing: Map<string, Vector3>;
  act: DeadAct | null;
  /** The Night of the Dead: it runs, burning. */
  wild: boolean;
  /** About to lend its bones to him: it lights up. */
  called: boolean;
}

/** One of the Necromancer's dead: bones that fly together, walk the road, claw at whoever they meet and fall apart. */
export function Skeleton({ id, spot, heading, watches, figures, standing, act, wild, called }: SkeletonProps) {
  const rig = useCreatureRig<DeadClip>("undead", IVORY);
  const root = useRef<Group>(null);
  const prowler = useRef(createProwler());
  const [clock] = useState(triggerClock);
  /** Clock second it began (re)assembling at, null for one found already standing. */
  const risesAt = useRef<number | null>(null);
  const lit = useRef(0);
  const [grave, setGrave] = useState<{ id: number; at: Vec3 } | null>(null);
  const mine = act?.ids.includes(id) ? act : null;
  const order = mine ? mine.ids.indexOf(id) : 0;

  useEffect(() => {
    const own = prowler.current.at;
    standing.set(id, own);
    return () => void standing.delete(id);
  }, [id, standing]);

  useFrame(({ clock: { elapsedTime: now } }, frame) => {
    const node = root.current;
    if (!node) return;
    const delta = Math.min(frame, 0.05);
    const body = prowler.current;
    const age = clock.age(mine?.id ?? null, now);
    goal.set(...spot);
    const swapped = body.placed && body.at.distanceTo(goal) > TOO_FAR;
    if (!body.placed || swapped) {
      const rises = swapped || mine?.act === "rise";
      body.placed = true;
      body.at.copy(goal);
      body.yaw = heading;
      risesAt.current = rises ? now + (swapped ? 0 : order * RISE_STAGGER) : null;
      if (rises) setGrave((last) => ({ id: (last?.id ?? 0) + 1, at: [...spot] }));
    }

    const risen = risesAt.current === null ? Infinity : now - risesAt.current;
    const rival = mine?.act === "duel" ? (mine.playerId ?? null) : watches;
    const live = rival ? figures.get(rival) : undefined;
    const pace = (TILE_PITCH * 1000) / (wild ? DEAD_MS.rush : DEAD_MS.step);
    let sunk = 0;
    let away = 0;
    let moving = false;

    const ending = mine?.act === "crumble" || mine?.act === "merge";
    const fighting = mine?.act === "duel" ? duelClip(age, mine.won ?? false) : null;
    if (ending || fighting === "crumble") {
      // The same key for a duel lost and the crumbling that follows it: it falls apart once.
      rig.play("crumble", { once: true, fade: 0.05, speed: mine?.act === "merge" ? 1.7 : 1 }, "end");
      if (mine?.act === "crumble") sunk = smoothstep(ramp(age, CRUMBLE_SECONDS - SINK_SECONDS, SINK_SECONDS));
      if (mine?.act === "merge") away = smoothstep(ramp(age, MERGE_LIFT, DEAD_MS.merge / 1000 - MERGE_LIFT));
    } else if (risen < RISE_SECONDS) {
      rig.play("rise", { once: true, fade: 0, speed: 1 }, risesAt.current);
    } else {
      watched.copy(live ?? goal).setY(body.at.y);
      moving = prowl(body, goal, live ? watched : null, pace * 1.1, delta);
      if (!moving && !live) body.yaw = turned(body.yaw, heading, delta * 4);
      if (fighting === "attack") rig.play("attack", { once: true, fade: 0.1 }, mine?.id);
      else if (moving) rig.play(wild ? "run" : "walk", { speed: wild ? 1.5 : 1.9 });
      else rig.play("idle", { speed: wild ? 2 : 1 });
      if (fighting && live) body.yaw = turned(body.yaw, facingTo(body.at, live), delta * 9);
    }

    lit.current += ((called ? 1 : wild ? 0.2 : 0) - lit.current) * Math.min(1, delta * 4);
    const birth = risen < Infinity ? 1 - smoothstep(ramp(risen, 0.9, 1.7)) : 0;
    rig.glow(SOUL_LIGHT, Math.max(birth * 0.35, away * 0.45, lit.current * 0.3));
    rig.eyes(wild || called ? WILD_EYES : DEAD_EYES, delta);
    rig.update(risen < 0 ? 0 : delta);

    node.visible = risen >= 0 && away < 1;
    node.position.copy(body.at);
    node.position.y -= sunk * 0.5;
    const owner = away > 0 && mine?.playerId ? figures.get(mine.playerId) : undefined;
    if (owner) {
      node.position.lerp(owner, away);
      node.position.y += Math.sin(Math.PI * away) * 3.2;
    }
    node.rotation.set(0, body.yaw + away * 9, 0);
    node.scale.setScalar(DEAD_SCALE * (1 - away * 0.55) * (1 - sunk * 0.3));
  });

  return (
    <>
      <group ref={root} visible={false}>
        <primitive object={rig.model} />
        <BeastShadow size={1.1} />
      </group>
      {grave && <GraveBurst key={grave.id} at={grave.at} size={0.85} delay={order * RISE_STAGGER} />}
      {mine?.act === "crumble" && <GraveBurst key={`end${mine.id}`} at={spot} size={0.5} delay={0.35} />}
    </>
  );
}
