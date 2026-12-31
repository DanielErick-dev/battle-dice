"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type Group, Vector3 } from "three";
import { splashWater } from "../shared/waterSplash";
import { LEVIATHAN_HEAD_TURN, swim as swayBody, useLeviathans } from "@/features/characters/auric/leviathan";
import { seededRandom } from "@/game/domain/core/random";
import { shoreline } from "./coast";
import { riverX, WATER_LEVEL, type IslandShape } from "./terrain";

/**
 * Out of sight it waits deep under the sea and hidden: down there the camera's view still reaches it, so it would
 * be drawn (shadow too) every frame for nothing. SceneWarmup compiles hidden meshes at load, so its first leap
 * doesn't stall.
 */
const HIDDEN_Y = -60;
/** How long the dragon is nose to tail, and how far and high one leap carries it. */
const LENGTH = 5;
const LEAP = { distance: 9, height: 3, seconds: 2.6 };
/** Seconds under water between two leaps (at least, plus up to the spread). */
const UNDER = { least: 7, spread: 7 };
/** How far out from the waterline it leaps: clear of the beach and the anchored boats' line. */
const OFFSHORE = 9;
/** How deep under the surface a leap starts and ends, so it breaks the water nose first. */
const DIVE = 1.2;

interface Leap {
  startedAt: number;
  x: number;
  z: number;
  /** Which way along the shore it leaps (unit length). */
  dx: number;
  dz: number;
}

/** Auric's Leviathan living off the island's shore: now and then it leaps out in an arc, its tail swaying. */
export function SeaDragon({ shape }: { shape: IslandShape }) {
  const [rig] = useLeviathans(1, LENGTH);
  const body = useRef<Group>(null);
  // Out at sea off the front and the sides (where the camera sees), each leap running along the shore.
  const reaches = useMemo(
    () =>
      shoreline(shape, 48)
        .filter(({ angle }) => Math.sin(angle) > -0.3)
        .map(({ x, z, angle }) => {
          const [ox, oz] = [Math.cos(angle), Math.sin(angle)];
          return { x: x + ox * OFFSHORE, z: z + oz * OFFSHORE, dx: -oz, dz: ox };
        }),
    [shape],
  );
  const random = useMemo(() => seededRandom(57), []);
  const leap = useRef<Leap | null>(null);
  // The first leap comes soon, so it's seen early in a match.
  const nextAt = useRef(4);
  const direction = useMemo(() => new Vector3(), []);
  useEffect(() => {
    body.current?.position.set(0, HIDDEN_Y, 0);
  }, []);

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const group = body.current;
    if (!group) return;
    if (!leap.current && now >= nextAt.current && reaches.length > 0) {
      const way = random() < 0.5 ? 1 : -1;
      const start = reaches[Math.floor(random() * reaches.length)]!;
      leap.current = { startedAt: now, x: start.x, z: start.z, dx: start.dx * way, dz: start.dz * way };
    }
    const current = leap.current;
    if (current) {
      if (rig) swayBody(rig, now, 1);
      const t = (now - current.startedAt) / LEAP.seconds;
      if (t >= 1) {
        leap.current = null;
        nextAt.current = now + UNDER.least + random() * UNDER.spread;
        group.position.y = HIDDEN_Y;
        group.visible = false;
      } else {
        group.visible = true;
        const at = (share: number) => {
          const along = (share - 0.5) * LEAP.distance;
          const y = WATER_LEVEL - DIVE + (LEAP.height + DIVE) * Math.sin(Math.PI * share);
          return [current.x + current.dx * along, y, current.z + current.dz * along] as const;
        };
        const [x, y, z] = at(t);
        const [ax, ay, az] = at(Math.min(1, t + 0.02));
        direction.set(ax - x, ay - y, az - z).normalize();
        group.position.set(x, y, z);
        // Its head leads along +x (see HEAD_TURN): turned to the way it travels, pitched along the arc.
        group.rotation.set(0, Math.atan2(-direction.z, direction.x), Math.asin(direction.y), "YZX");
        // Breaking the surface on the way up and back down: a splash each time.
        const surfaced = y > WATER_LEVEL;
        const wasUp = group.userData.surfaced === true;
        if (surfaced !== wasUp) splashWater(x, z);
        group.userData.surfaced = surfaced;
      }
    }
  });

  return (
    <group>
      <group ref={body} visible={false}>
        {rig && <primitive object={rig.object} rotation-y={LEVIATHAN_HEAD_TURN} />}
      </group>
    </group>
  );
}

/** The river dragon's length, how fast it swims and how low it rides (its middle under the surface). */
const SWIMMER = { length: 3.6, speed: 3.2, ride: 0.45 };
/** Seconds hidden between two swims (at least, plus up to the spread). */
const SWIM_PAUSE = { least: 10, spread: 10 };
/** Over this many units at each end of a swim it rises from, and sinks back into, the deep. */
const SURFACING = 6;

/**
 * A smaller Leviathan swimming the island's stream now and then, its back out of the water: it rises at one end,
 * winds down (or up) the whole stream under the bridges and sinks at the other.
 */
export function RiverDragon({ shape }: { shape: IslandShape }) {
  const [rig] = useLeviathans(1, SWIMMER.length, false);
  const body = useRef<Group>(null);
  const random = useMemo(() => seededRandom(91), []);
  const swim = useRef<{ startedAt: number; down: boolean; sank: boolean } | null>(null);
  const nextAt = useRef(9);
  // Its height against its length, as fitted (the model is about a fifth as tall as it is long).
  const scale = SWIMMER.length * 0.45;
  const [fromZ, toZ] = [shape.backZ - 2, shape.centerZ + shape.halfDepth * 0.95];
  const reach = toZ - fromZ;

  useFrame(({ clock }) => {
    const group = body.current;
    if (!group) return;
    const now = clock.elapsedTime;
    if (!swim.current && now >= nextAt.current) swim.current = { startedAt: now, down: random() < 0.6, sank: false };
    const current = swim.current;
    if (!current) return;
    const travelled = (now - current.startedAt) * SWIMMER.speed;
    if (travelled >= reach) {
      swim.current = null;
      nextAt.current = now + SWIM_PAUSE.least + random() * SWIM_PAUSE.spread;
      group.position.y = HIDDEN_Y;
      group.visible = false;
      return;
    }
    group.visible = true;
    if (rig) swayBody(rig, now, 1);
    const way = current.down ? 1 : -1;
    const z = current.down ? fromZ + travelled : toZ - travelled;
    const x = riverX(shape, z);
    const ahead = riverX(shape, z + way * 0.5);
    const surfaced = Math.min(1, travelled / SURFACING, (reach - travelled) / SURFACING);
    // A splash as its back breaks the surface, and another as it dives at the far end.
    const diving = reach - travelled < SURFACING * 0.5;
    if (travelled === 0 || (diving && !current.sank)) splashWater(x, z, 0.6);
    if (diving) current.sank = true;
    const wave = now * 3 + z * 0.6;
    group.position.set(x, WATER_LEVEL - scale * SWIMMER.ride - (1 - surfaced) * scale + Math.sin(wave) * 0.08, z);
    // Head along +x, turned down the stream, rolling up and down over the swell and swaying side to side.
    const heading = Math.atan2(-(way * 0.5), ahead - x);
    group.rotation.set(0, heading + Math.sin(wave * 0.7) * 0.15, Math.cos(wave) * 0.12, "YZX");
  });

  return (
    <group ref={body} position-y={HIDDEN_Y} visible={false}>
      {rig && <primitive object={rig.object} rotation-y={LEVIATHAN_HEAD_TURN} />}
    </group>
  );
}
