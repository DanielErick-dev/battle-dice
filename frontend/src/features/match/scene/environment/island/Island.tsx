"use client";

import { useMemo } from "react";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { TrailRoad } from "../shared/TrailRoad";
import { Bridges } from "./Bridges";
import { planCoast } from "./coast";
import { paintDirtRoad } from "./dirtRoad";
import { GrassTufts } from "./GrassTufts";
import { GroundFog } from "./GroundFog";
import { Fireflies } from "./Fireflies";
import { AirMotes } from "./AirMotes";
import { Flocks } from "./Flocks";
import { SeaSpray, type SprayRock } from "./SeaSpray";
import { useIslandGround } from "./ground";
import {
  Benches,
  Lanterns,
  MESHY_SWAPS,
  SCATTER_REACH,
  SCATTER_SWAPS,
  ScatterProps,
  SwappedPiece,
  TrailSign,
} from "./Furniture";
import type { PropId } from "@/features/characters/core/props";
import { bridgeSpans, benchSpots, lanternSpots, scatterProps } from "./scatter";
import type { ContactSpot } from "../shared/groundContact";
import { CONTACT, useGroundContact, useLampPools } from "./groundMaps";
import type { Placed } from "../shared/Instances";
import { planSettlements } from "./settlements";
import { Bats, Crows, crowSpots } from "./Fauna";
import { groundAt, WATER_LEVEL, type IslandShape } from "./terrain";
import { KIT_SCALE } from "./townPieces";
import { RiverDragon, SeaDragon } from "./SeaDragon";
import { Woods } from "./Woods";
import { CHARACTER_IDS, type CharacterId } from "@/features/characters";
import { Landmarks } from "./Landmarks";
import { LANDMARK_RADIUS, planLandmarks } from "./landmarks";

/** How far round a piece the ground is sampled: it sits on the lowest point, never hanging off a slope. */
const TOWN_FOOTPRINT = 1;
const COAST_FOOTPRINT = 0.5;
/** Pieces afloat keep their height: settling them would sink them to the sea floor. */
const AFLOAT = new Set(["boat-row-small", "structure-platform-dock"]);
/** Every few lamp posts, a bench beside one. */
const BENCH_EVERY = 3;

/** The lowest ground under a piece's footprint, so it never floats over a drop. */
function settled(shape: IslandShape, { x, y, z }: { x: number; y: number; z: number }, radius: number): number {
  let lowest = y;
  for (let step = 0; step < 8; step++) {
    const angle = (step / 8) * Math.PI * 2;
    lowest = Math.min(lowest, groundAt(shape, x + Math.cos(angle) * radius, z + Math.sin(angle) * radius).height);
  }
  return lowest;
}

/** Trees, rocks and bushes keep this far from a landmark's edge. */
const LANDMARK_CLEARING = 0.8;

interface IslandProps {
  trail: readonly Vec3[];
  shape: IslandShape;
  /** Characters in the match: only their landmarks stand on the island. */
  characters: readonly CharacterId[];
}

/**
 * The countryside pieces drawn as `prop`, each sat on the lowest ground under its whole spread (a wide rock on a
 * slope otherwise hangs off it); one whose spread reaches the water is left out, rather than float on the sea.
 */
function grounded<T extends { piece: string; x: number; y: number; z: number; scale: number }>(
  shape: IslandShape,
  items: readonly T[],
  prop: PropId,
): T[] {
  const reach = SCATTER_REACH[prop] ?? 0.5;
  return items.flatMap((item) => {
    const swap = SCATTER_SWAPS[item.piece];
    if (swap?.prop !== prop) return [];
    const spread = item.scale * swap.heightPerScale * reach;
    const lowest = Math.min(settled(shape, item, spread), settled(shape, item, spread / 2));
    return lowest < WATER_LEVEL + 0.1 ? [] : [{ ...item, y: lowest }];
  });
}

/** The village's houses and taverns were taken off the island (too much clutter): their spots just stay clear. */
function withoutHouses<T extends { piece: string }>(placements: readonly T[]): T[] {
  return placements.filter(({ piece }) => !piece.startsWith("building_home") && !piece.startsWith("building_tavern"));
}

/** Pines are placed only where they hide no tile from the camera. */
export function Island({ trail, shape, characters }: IslandProps) {
  const ground = useIslandGround(shape);
  const town = useMemo(() => planSettlements(shape, trail), [shape, trail]);
  // Planned for the whole roster, so each character's landmark always stands on its own spot.
  const allLandmarks = useMemo(() => planLandmarks(shape, trail, town.blockers, CHARACTER_IDS), [shape, trail, town]);
  const playing = characters.join(",");
  const landmarks = useMemo(
    () => allLandmarks.filter((spot) => playing.split(",").includes(spot.character)),
    [allLandmarks, playing],
  );
  const cleared = useMemo(() => {
    const reach = LANDMARK_RADIUS + LANDMARK_CLEARING;
    return <T extends { x: number; z: number }>(items: readonly T[]) =>
      items.filter((item) => landmarks.every((spot) => Math.hypot(spot.x - item.x, spot.z - item.z) > reach));
  }, [landmarks]);
  const rawScatter = useMemo(() => scatterProps(shape, trail, town.blockers), [shape, trail, town]);
  const scatter = useMemo(
    () => ({ ...rawScatter, trees: cleared(rawScatter.trees), groves: cleared(rawScatter.groves) }),
    [rawScatter, cleared],
  );
  // Planned from the whole scatter so the coast stays the same whoever plays; the landmarks clear it after.
  const coast = useMemo(() => planCoast(shape, trail, town, rawScatter), [shape, trail, town, rawScatter]);
  const townItems = useMemo(
    () =>
      withoutHouses(town.placements).map((placement) => ({
        ...placement,
        y: settled(shape, placement, TOWN_FOOTPRINT * placement.scale),
        scale: placement.scale * KIT_SCALE,
      })),
    [town, shape],
  );
  const coastItems = useMemo(
    () =>
      cleared(coast.pieces).map((piece) =>
        AFLOAT.has(piece.piece) ? piece : { ...piece, y: settled(shape, piece, COAST_FOOTPRINT) },
      ),
    [coast, shape, cleared],
  );
  // Kit pieces swapped for Meshy models at the same spots.
  const scattered = useMemo(
    () =>
      [...new Set(Object.values(SCATTER_SWAPS).map(({ prop }) => prop))]
        .map((prop) => ({ prop, items: grounded(shape, [...townItems, ...coastItems], prop) }))
        .filter(({ items }) => items.length > 0),
    [shape, townItems, coastItems],
  );
  // Only our own models stand on the island: the kits' fences, crates and other buildings are left out (their spots
  // are kept); a campfire went with the kit's tents.
  const swapped = [...townItems, ...coastItems].filter(
    (item) => item.piece in MESHY_SWAPS && item.piece !== "campfire_logs",
  );
  const lanterns = useMemo(() => lanternSpots(trail, shape), [trail, shape]);
  useLampPools(lanterns, shape);
  const benches = useMemo(() => benchSpots(trail, shape, BENCH_EVERY), [trail, shape]);
  const bridges = useMemo(() => bridgeSpans(trail, shape), [trail, shape]);
  const crows = useMemo(() => crowSpots(shape, trail), [shape, trail]);
  const contact = useMemo((): ContactSpot[] => {
    const planted = (items: readonly Placed[], { reach, strength }: { reach: number; strength: number }) =>
      items.map(({ x, z, size }) => ({ x, z, radius: size * reach, strength }));
    const fixed = (x: number, z: number, { reach, strength }: { reach: number; strength: number }) => ({
      x,
      z,
      radius: reach,
      strength,
    });
    return [
      ...planted(scatter.trees, CONTACT.tree),
      ...planted(scatter.groves, CONTACT.grove),
      ...scattered.flatMap(({ prop, items }) =>
        items.map((item) => {
          const swap = SCATTER_SWAPS[item.piece];
          const height = item.scale * (swap?.heightPerScale ?? 0.3);
          const radius = height * (SCATTER_REACH[prop] ?? 0.5) * CONTACT.rock.reach;
          return { x: item.x, z: item.z, radius, strength: CONTACT.rock.strength };
        }),
      ),
      ...lanterns.map(({ at }) => fixed(at[0], at[2], CONTACT.lamp)),
      ...benches.map(({ at }) => fixed(at[0], at[2], CONTACT.bench)),
      ...landmarks.map(({ x, z }) => fixed(x, z, CONTACT.landmark)),
    ];
  }, [scatter, scattered, lanterns, benches, landmarks]);
  useGroundContact(shape, trail, contact);
  // Rocks low by the water take the waves' spray.
  const sprayRocks = useMemo(
    (): SprayRock[] =>
      scattered
        .filter(({ prop }) => prop === "islandRock")
        .flatMap(({ items }) => items.filter((item) => item.y < WATER_LEVEL + 0.45))
        .map((item) => ({
          x: item.x,
          z: item.z,
          size: item.scale * (SCATTER_SWAPS[item.piece]?.heightPerScale ?? 0.3),
        })),
    [scattered],
  );

  return (
    <group>
      <mesh name="chão da ilha" geometry={ground.geometry} material={ground.material} receiveShadow />
      <TrailRoad trail={trail} heightAt={(x, z) => groundAt(shape, x, z).height} paint={paintDirtRoad} />
      <Woods trees={scatter.trees} groves={scatter.groves} />
      <Bats shape={shape} />
      <Flocks shape={shape} />
      <Crows spots={crows} />
      {scattered.map(({ prop, items }) => (
        <ScatterProps key={prop} prop={prop} items={items} />
      ))}
      {swapped.map((item, index) => (
        <SwappedPiece key={index} item={item} />
      ))}
      {trail[0] && (
        <TrailSign
          position={[trail[0][0] - 2.2, groundAt(shape, trail[0][0] - 2.2, trail[0][2]).height, trail[0][2]]}
        />
      )}
      <Landmarks spots={landmarks} />
      <GrassTufts tufts={scatter.tufts} />
      <GroundFog spots={scatter.tufts} />
      <Fireflies spots={scatter.tufts} />
      <AirMotes />
      <Bridges spans={bridges} />
      <SeaSpray shape={shape} rocks={sprayRocks} />
      <SeaDragon shape={shape} />
      <RiverDragon shape={shape} />
      <Lanterns spots={lanterns} />
      <Benches spots={benches} />
    </group>
  );
}
