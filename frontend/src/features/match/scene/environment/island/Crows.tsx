"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { PROPS } from "@/features/characters/core/props";
import { bend, joint, useRigged, Z } from "@/features/shared/three/rig";
import { nearestFigure, perch, type CrowSpot } from "./crowPerch";

/** World size: a crow's height (a figure is about 1.7). */
const CROW_HEIGHT = 0.42;
/** Bone names from the Meshy bind poses; the sat crow's wings are skinned to its back, so a second model flies. */
const CROW = { chest: "Bone_002", neck: "Bone_022", head: "Bone_020", beak: "Bone_052", tail: "Bone_017" };
/** The flying crow (a second model, wings spread): shoulders and elbows of each wing. */
const CROW_FLIGHT = { shoulders: ["Bone_018", "Bone_022"], elbows: ["Bone_017", "Bone_021"] };
/** A crow's flight: sat, taking off away from whoever came near, gone off out of sight, or coming back to land. */
type Flight = { phase: "sat" | "leaving" | "away" | "returning"; since: number; to: Vector3 };

/** Someone this close sends a crow off; it only comes back once nobody is this close to its spot. */
const STARTLE_RADIUS = 2.6;
const CLEAR_RADIUS = 3.6;
const LEAVE_SECONDS = 2.6;
const AWAY_SECONDS = 9;
const RETURN_SECONDS = 3.4;
/** Where it flies off to: this far out from its spot, and this high. */
const FLIGHT_REACH = 14;
const FLIGHT_HEIGHT = 6;
/** The flying crow's wingspan, matched to the sat one's height. */
const CROW_SPAN = 0.95;
// Unused models are hidden, not culled: skinned meshes draw regardless of the camera (see useRigged).

/** Crows sat by the road going through their little round; one takes off as a figure comes near and lands back later. */
export function Crows({ spots }: { spots: readonly CrowSpot[] }) {
  const sat = useRigged(PROPS.islandCrow, CROW_HEIGHT, "y", spots.length, true);
  const flying = useRigged(PROPS.islandCrowFlight, CROW_SPAN, "x", spots.length, true);
  const satHolders = useRef<(Group | null)[]>([]);
  const flyHolders = useRef<(Group | null)[]>([]);
  const rigs = useMemo(
    () =>
      sat.map((crow, index) => ({
        chest: joint(crow, CROW.chest),
        neck: joint(crow, CROW.neck),
        head: joint(crow, CROW.head),
        beak: joint(crow, CROW.beak),
        tail: joint(crow, CROW.tail),
        shoulders: CROW_FLIGHT.shoulders.map((name) => joint(flying[index]!, name)),
        elbows: CROW_FLIGHT.elbows.map((name) => joint(flying[index]!, name)),
        offset: index * 2.3,
        look: (index % 3) - 1,
        flight: { phase: "sat", since: 0, to: new Vector3() } as Flight,
      })),
    [sat, flying],
  );
  const ahead = useMemo(() => new Vector3(), []);
  const from = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    rigs.forEach((rig, index) => {
      const satHolder = satHolders.current[index];
      const flyHolder = flyHolders.current[index];
      const spot = spots[index];
      if (!satHolder || !flyHolder || !spot) return;
      const flight = rig.flight;
      const elapsed = time - flight.since;
      const nearest = nearestFigure(spot);

      if (flight.phase === "sat" && nearest.distance < STARTLE_RADIUS) {
        // Away from whoever came, a little to one side, out and up.
        const away = Math.atan2(spot.x - nearest.x, spot.z - nearest.z) + Math.sin(rig.offset) * 0.6;
        flight.to.set(
          spot.x + Math.sin(away) * FLIGHT_REACH,
          spot.y + FLIGHT_HEIGHT,
          spot.z + Math.cos(away) * FLIGHT_REACH,
        );
        Object.assign(flight, { phase: "leaving", since: time });
      } else if (flight.phase === "leaving" && elapsed > LEAVE_SECONDS) {
        Object.assign(flight, { phase: "away", since: time });
      } else if (flight.phase === "away" && elapsed > AWAY_SECONDS && nearest.distance > CLEAR_RADIUS) {
        Object.assign(flight, { phase: "returning", since: time });
      } else if (flight.phase === "returning" && elapsed > RETURN_SECONDS) {
        Object.assign(flight, { phase: "sat", since: time });
      }

      satHolder.visible = flight.phase === "sat";
      flyHolder.visible = flight.phase === "leaving" || flight.phase === "returning";
      if (flight.phase === "sat") {
        perch(rig, satHolder, spot, time);
        return;
      }
      if (flight.phase === "away") return;
      // Leaving it climbs steeply at first; coming back it glides down and flares onto its spot.
      const leaving = flight.phase === "leaving";
      const t = Math.min(1, (time - flight.since) / (leaving ? LEAVE_SECONDS : RETURN_SECONDS));
      const along = (u: number, out: Vector3) => {
        const k = leaving ? u * u : 1 - (1 - u) * (1 - u);
        from.set(spot.x, spot.y, spot.z);
        const [start, end] = leaving ? [from, flight.to] : [flight.to, from];
        out.lerpVectors(start, end, k);
        // A climb that lifts early (off the ground fast) whichever way it flies.
        const lift = leaving ? Math.sqrt(u) : 1 - (1 - u) ** 0.5;
        out.y = start.y + (end.y - start.y) * lift;
        return out;
      };
      along(t, flyHolder.position);
      along(Math.min(1, t + 0.05), ahead);
      if (ahead.distanceToSquared(flyHolder.position) > 1e-6) flyHolder.lookAt(ahead);
      // Hard beats lifting off, slower ones gliding in, wings held out over the last stretch.
      const beat = leaving ? 6 : 3.5;
      const strength = leaving ? 1 : t > 0.75 ? 0.25 : 0.7;
      const down = 0.5 + Math.sin(time * beat * Math.PI * 2 + rig.offset) * 0.5;
      const sweep = down * 1.1 * strength;
      bend(rig.shoulders[0] ?? null, Z, sweep);
      bend(rig.shoulders[1] ?? null, Z, -sweep);
      bend(rig.elbows[0] ?? null, Z, -(1 - down) * 0.3 * strength);
      bend(rig.elbows[1] ?? null, Z, (1 - down) * 0.3 * strength);
    });
  });

  return (
    <>
      {sat.map((crow, index) => (
        <group key={`sat${index}`} ref={(node) => void (satHolders.current[index] = node)}>
          <primitive object={crow} />
        </group>
      ))}
      {flying.map((crow, index) => (
        <group key={`fly${index}`} ref={(node) => void (flyHolders.current[index] = node)} visible={false}>
          <primitive object={crow} />
        </group>
      ))}
    </>
  );
}
